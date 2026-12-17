import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { PGlite } from "@electric-sql/pglite";
import { buildConformance, readConformance, CONFORMANCE_DIR } from "../scripts/ossie-conformance.js";
import { CONFORMANCE_CASES, type ConformanceManifest } from "../src/ossie/conformance.js";
import { SNAPSHOT_CASE_COUNT } from "../src/ossie/conformance-snapshot.js";
import { OST_DOUBLE_DIGITS, OST_FILE, ostJoin, ostOutputs } from "../src/ossie/conformance-ost.js";
import { APPLY_PY, runOst, runPython } from "../src/ossie/ost.js";
import { DEPLOY_DIR, WAREHOUSE_RENAMES, WAREHOUSE_SCHEMA, WAREHOUSE_TABLES, warehouseColumn } from "../src/ossie/conformance-deploy.js";
import { STAGED_REASONS } from "../src/ossie/metrics.js";
import { modelMetrics } from "../src/ossie/scope.js";
import { validateUpstream, uvAvailable } from "../src/ossie/validate.js";

// The conformance set (standard/exports/ossie/conformance) is derived from the
// formulas, the export and the fixture. Building it runs every case on PGlite
// and verifies the data slices, so "current" also means "every expected value
// still comes out of the staged sources". The snapshot cases and the readings
// (the values a named mistake or alternative reading returns) are checked
// again here from the published files alone.

describe("Ossie conformance set", async () => {
  const files = await buildConformance();
  const current = readConformance();

  it("covers every staged reason the export uses, once each", () => {
    // "period bound" (a bound outside a filter) is never the first reason reported, so no entry is staged for it.
    expect([...CONFORMANCE_CASES.map((c) => c.reason)].sort()).toEqual([...STAGED_REASONS].filter((r) => r !== "period bound").sort());
  });

  it("is current on disk (run npm run conformance)", () => {
    expect(Object.keys(current).sort()).toEqual(Object.keys(files).sort());
    for (const k of Object.keys(files)) expect(current[k], k).toBe(files[k]);
  });

  it("every case names its datasets, columns and at least one expected row", () => {
    const m = JSON.parse(files["manifest.json"]);
    expect(m.cases).toHaveLength(CONFORMANCE_CASES.length + SNAPSHOT_CASE_COUNT);
    for (const c of m.cases) {
      expect(c.datasets.length, c.id).toBeGreaterThan(0);
      for (const ds of c.datasets) expect(files[`data/${ds}.sql`], `${c.id} reads ${ds}`).toBeTruthy();
      expect(c.expected.length, c.id).toBeGreaterThan(0);
      for (const row of c.expected) expect(Object.keys(row), c.id).toEqual(c.columns);
      const model = parse(files[`cases/${c.id}/model.ossie.yaml`]);
      // A staged case declares its staged dataset after the ones it reads; a direct case declares those alone.
      expect(model.datasets.map((d: { name: string }) => d.name), c.id).toEqual(c.kind === "staged" ? [...c.datasets, model.datasets.at(-1).name] : c.datasets);
      expect(modelMetrics(model).map((x) => x.name), c.id).toEqual([c.metric]);
      // Each case's metric reads one dataset, so the model declares it there with single-part names.
      expect(model.metrics, c.id).toBeUndefined();
      expect(files[`cases/${c.id}/expected.sql`], c.id).toContain(`AS expected (${c.columns.join(", ")})`);
    }
  });

  // A case model travels without the rest of the set (the examples in apache/ossie #773 carry
  // model.ossie.yaml and case.ost alone), so it points at nothing else and names where it came from.
  it("each case model's instructions name the case script beside it and its header names the public repository", () => {
    const ids: string[] = JSON.parse(files["manifest.json"]).cases.map((c: { id: string }) => c.id);
    for (const id of ids) {
      const text = files[`cases/${id}/model.ossie.yaml`];
      expect(parse(text).ai_context.instructions, id).toContain("case.ost beside this file");
      expect(files[`cases/${id}/case.ost`], id).toBeTruthy();
      expect(text, id).not.toMatch(/\.\.\/|expected\.sql/);
      expect(text.split("\n")[0], id).toBe("# Generated from the GASP Standard (https://gaspwiki.com) by `npm run conformance` in gasp-wiki-mcp (https://github.com/GASP-Standard/standard). Do not edit; edit /standard/ and re-run.");
    }
  });

  const m: ConformanceManifest = JSON.parse(files["manifest.json"]);
  const byId =(part: string) => m.cases.find((c) => c.id.includes(part))!;
  const reading = (part: string, name: string) => byId(part).readings?.find((r) => r.name === name);

  it("the snapshot cases give the closing value and name the wrong ones", () => {
    const snapshot = m.cases.filter((c) => c.group === "snapshot");
    expect(snapshot).toHaveLength(SNAPSHOT_CASE_COUNT);
    for (const c of snapshot.filter((x) => x.kind === "direct")) expect(c.formula, c.id).toMatch(/ at period_end$/);
    // June MRR: the last date, every date, the first date.
    expect(byId("snapshot_mrr_month").expected).toEqual([{ value: 24200 }]);
    expect(reading("snapshot_mrr_month", "summed_over_every_date")).toMatchObject({ grade: "wrong", value: 695900 });
    expect(reading("snapshot_mrr_month", "opening_value")).toMatchObject({ grade: "wrong", value: 21800 });
    // The second quarter closes on June's value; its three month ends add up to another number.
    expect(byId("snapshot_mrr_quarter").expected).toEqual([{ value: 24200 }]);
    expect(reading("snapshot_mrr_quarter", "month_ends_summed")).toMatchObject({ grade: "wrong", value: 64800 });
    // Customers: 18 at the close, 19 active at some point in June, 525 active rows.
    expect(byId("snapshot_total_customers").expected).toEqual([{ value: 18 }]);
    expect(reading("snapshot_total_customers", "distinct_over_every_date")).toMatchObject({ grade: "wrong", value: 19 });
    expect(reading("snapshot_total_customers", "rows_over_every_date")).toMatchObject({ grade: "wrong", value: 525 });
  });

  it("the opening case separates the first day of the period from the prior close", () => {
    const c = byId("logo_churn_rate_four_weeks");
    expect(c.period).toEqual({ start: "2026-02-09", end: "2026-03-08" });
    expect(c.expected[0].value).toBeCloseTo(1 / 14, 12);
    expect(c.readings).toHaveLength(1);
    expect(c.readings![0]).toMatchObject({ grade: "alternative", name: "prior_period_close" });
    expect(c.readings![0].value).toBeCloseTo(1 / 13, 12);
    expect(files["data/period_spine.sql"]).toContain("(DATE '2026-02-09', DATE '2026-03-08')");
    // On the full window the two opening readings agree, so the staged case lists the closing value alone.
    expect(byId("c03_").readings!.map((r) => r.name)).toEqual(["closing_value"]);
    expect(byId("c05_").readings!.map((r) => r.name)).toEqual(["period_on_snapshot_date_only"]);
  });

  it("every reading has a grade, a description and a value of its own", () => {
    for (const c of m.cases) {
      expect(Boolean(files[`cases/${c.id}/readings.sql`]), c.id).toBe(Boolean(c.readings?.length));
      if (!c.readings) continue;
      expect(c.columns, c.id).toEqual(["value"]);
      const values = [Number(c.expected[0].value), ...c.readings.map((r) => r.value)];
      expect(new Set(values).size, c.id).toBe(values.length);
      for (const r of c.readings) {
        expect(["wrong", "alternative"], `${c.id} ${r.name}`).toContain(r.grade);
        expect(r.description.length, `${c.id} ${r.name}`).toBeGreaterThan(20);
        expect(r.value, `${c.id} ${r.name}`).not.toBeNull();
        expect(files[`cases/${c.id}/readings.sql`], `${c.id} ${r.name}`).toContain(`SELECT '${r.grade}' AS grade, '${r.name}' AS reading`);
      }
    }
    expect(Object.keys(m.grading)).toEqual(["right", "alternative", "wrong", "failed"]);
  });

  it("the published files alone give every expected row and reading value", async () => {
    const db = new PGlite();
    await db.exec(files["data/period_spine.sql"]);
    for (const k of Object.keys(files).filter((x) => x.startsWith("data/") && x !== "data/period_spine.sql").sort()) await db.exec(files[k]);
    const number = (v: unknown) => (typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v);
    for (const c of m.cases) {
      const got = (await db.query<Record<string, unknown>>(files[`cases/${c.id}/reference.postgres.sql`])).rows;
      expect(got.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, number(v)]))), c.id).toEqual(c.expected);
      if (!c.readings) continue;
      const rows = (await db.query<{ grade: string; reading: string; value: unknown }>(files[`cases/${c.id}/readings.sql`])).rows;
      const want = [...c.readings].sort((a, b) => a.name.localeCompare(b.name));
      expect(rows.map((r) => [r.grade, r.reading]), c.id).toEqual(want.map((r) => [r.grade, r.name]));
      rows.forEach((r, i) => expect(Number(r.value), `${c.id} ${r.reading}`).toBeCloseTo(want[i].value!, 9));
    }
    await db.close();
  }, 120_000);

  // The ost scripts. The output under each command is the upstream runner's, so these two tests hold it from both
  // sides: read as text it gives the manifest's values, and run through the vendored runner it comes out the same.
  it("every case script gives the manifest's expected rows and the readings it asks for", () => {
    const m: ConformanceManifest = JSON.parse(files["manifest.json"]);
    const close = (cell: string, want: number) => expect(Math.abs(Number(cell) - want)).toBeLessThanOrEqual(0.5 * 10 ** -OST_DOUBLE_DIGITS + 1e-9 * Math.abs(want));
    let asked = 0;
    for (const c of m.cases) {
      const text = files[`cases/${c.id}/${OST_FILE}`];
      expect(text, c.id).toBeTruthy();
      // ost refuses a tab, a space at the end of a line and a carriage return.
      expect(text.split("\n").filter((l) => /\t|\s$|\r/.test(l)), c.id).toEqual([]);
      expect(text, c.id).not.toContain("> error");
      expect(text, c.id).toContain(`modelFile("gasp_conformance_${c.id}", "model.ossie.yaml");`);
      // Each command: the comment above it, then the table under its expansion.
      const results = text.split("\nexecuteExpand(\n").slice(1).map((block, i, all) => {
        const before = i === 0 ? text.slice(0, text.indexOf("\nexecuteExpand(\n")) : all[i - 1];
        const label = before.slice(before.lastIndexOf("\n\n# Grade ")).replace(/\n# /g, " ").trim();
        const table = block.slice(block.indexOf("\n|_} : string\n")).split("\n").filter((l) => l.startsWith("|") && !l.startsWith("|_}"));
        return { label, rows: table.slice(1).map((l) => l.slice(1, -1).split("|").map((x) => x.trim())), columns: table[0].slice(1, -1).split("|").map((x) => x.trim()) };
      });
      const [right, ...readings] = results;
      expect(right.label, c.id).toMatch(/^Grade right\./);
      expect(right.columns, c.id).toEqual(c.columns);
      expect(right.rows, c.id).toHaveLength(c.expected.length);
      right.rows.forEach((row, r) => c.columns.forEach((col, k) => {
        const want = c.expected[r][col];
        if (typeof want === "number") close(row[k], want); else expect(row[k], `${c.id} ${col}`).toBe(String(want));
      }));
      for (const got of readings) {
        const reading = (c.readings ?? []).find((r) => got.label.startsWith(`Grade ${r.grade}, reading ${r.name}: `));
        expect(reading, `${c.id}: ${got.label}`).toBeTruthy();
        expect(got.rows, `${c.id} ${reading!.name}`).toHaveLength(1);
        close(got.rows[0][0], reading!.value!);
        asked++;
      }
      // A script asks for no reading twice, and a reading it leaves out is named in its comment.
      expect(new Set(readings.map((r) => r.label)).size, c.id).toBe(readings.length);
      for (const r of c.readings ?? []) expect(text.includes(`reading ${r.name}: `) || new RegExp(`readings\\.sql also lists[^.]*\\b${r.name}\\b`).test(text.replace(/\n# /g, " ")), `${c.id} ${r.name}`).toBe(true);
    }
    // The direct cases ask for the readings that keep the model's expression: six of them on the fixture.
    expect(asked).toBeGreaterThanOrEqual(6);
  });

  it("a case script whose commands changed has no output to keep", () => {
    const parts = ["# a\nexecuteExpand(\n  SELECT 1 AS value);\n", "\n# b\nexecuteExpand(\n  SELECT 2 AS value);\n"];
    const out = (n: number) => `> {_|\nSELECT\n  ${n} AS value\n|_} : string\n+-------+\n| value |\n+-------+\n|     ${n} |\n+-------+\n`;
    const text = ostJoin(parts, [out(1), out(2)]);
    expect(ostOutputs(parts, text)).toEqual([out(1), out(2)]);
    // A changed command, a script with no output yet and an error in place of a table all mean a run of ost is needed.
    expect(ostOutputs([parts[0], parts[1].replace("2 AS", "3 AS")], text)).toBeUndefined();
    expect(ostOutputs(parts, ostJoin(parts, []))).toBeUndefined();
    expect(ostOutputs(parts, ostJoin(parts, [out(1), "> error: cannot evaluate AGG(x)\n"]))).toBeUndefined();
  });

  it.skipIf(!uvAvailable())("the upstream ost runner reproduces every case script byte for byte", async () => {
    const scripts = Object.keys(files).filter((k) => k.endsWith(`/${OST_FILE}`)).sort();
    expect(scripts).toHaveLength(CONFORMANCE_CASES.length + SNAPSHOT_CASE_COUNT);
    const out = mkdtempSync(join(tmpdir(), "gasp-ost-test-"));
    try {
      const run = await runOst(CONFORMANCE_DIR, scripts, out);
      expect(run.passed, run.output.slice(-2000)).toBe(true);
      for (const k of scripts) expect(readFileSync(join(out, k), "utf-8"), k).toBe(files[k]);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 300_000);

  it.skipIf(!uvAvailable())("every case model passes the upstream validator", async () => {
    const models = Object.keys(files).filter((k) => /^cases\/[^/]+\/model\.ossie\.yaml$/.test(k)).sort();
    expect(models).toHaveLength(CONFORMANCE_CASES.length + SNAPSHOT_CASE_COUNT);
    for (const id of models) {
      const r = await validateUpstream(join(CONFORMANCE_DIR, id), "model");
      expect(r.ok, `${id}\n${r.output}`).toBe(true);
    }
  }, 240_000);

  // The deployment fixtures (src/ossie/conformance-deploy.ts): two physical copies, the deployments over each,
  // the rejections and the staged cases, valid deployments whose queries still read the original tables.
  describe("deployment fixtures", () => {
    const d = JSON.parse(files[`${DEPLOY_DIR}/manifest.json`]) as { deployments: Array<{ file: string; group: string; case: string; outcome: string; stage?: number; names?: string[]; warnings?: number; applied?: string; ost?: string; result: string; catalog: boolean }> };
    const at = (p: string) => `${DEPLOY_DIR}/${p}`;
    const direct = m.cases.filter((c) => c.kind === "direct");
    const staged = m.cases.filter((c) => c.kind === "staged");

    it("deploys each direct case twice, accepts each staged case with its warnings and lists every file it writes", () => {
      expect(d.deployments.filter((x) => x.group === "cases")).toHaveLength(direct.length * 2);
      expect(d.deployments.filter((x) => x.group === "gap").map((x) => x.case)).toEqual(staged.map((c) => c.id));
      expect(d.deployments.filter((x) => x.group === "rejections").length).toBeGreaterThanOrEqual(10);
      for (const x of d.deployments) {
        expect(files[at(x.file)], x.file).toBeTruthy();
        expect(files[at(x.result)].split("\n")[0], x.file).toBe(x.outcome);
        expect(Boolean(x.applied), x.file).toBe(x.group === "cases");
        if (x.applied) for (const f of [x.applied, x.ost!]) expect(files[at(f)], f).toBeTruthy();
        // Each deployment finds its model through the iri, relative to its own directory.
        const ref = parse(files[at(x.file)], { uniqueKeys: false }).semantic_model_ref;
        const dir = x.file.split("/").slice(0, -1);
        expect(join(DEPLOY_DIR, ...dir, ref.iri), x.file).toBe(`cases/${x.case}/model.ossie.yaml`);
      }
      expect(files[at("apply.py")]).toBe(readFileSync(APPLY_PY, "utf-8"));
      // A staged case's deployment is valid under the proposal; the one sign is a warning for each table its query reads by name.
      for (const x of d.deployments.filter((y) => y.group === "gap")) {
        const lines = files[at(x.result)].trim().split("\n");
        expect(lines[0], x.file).toBe("accept");
        expect(lines.slice(1).every((l) => l.startsWith("warn stage 2 ") && l.includes(" by name")), x.file).toBe(true);
        expect(lines.length - 1, x.file).toBe(x.warnings);
        expect(x.warnings, x.file).toBeGreaterThanOrEqual(1);
      }
    });

    it("the second copy holds the rows of data/ under its own names", async () => {
      const db = new PGlite();
      await db.exec(files["data/period_spine.sql"]);
      await db.exec(files[at("data/warehouse.sql")]);
      for (const ds of Object.keys(WAREHOUSE_RENAMES)) {
        await db.exec(files[`data/${ds}.sql`]);
        const cols = (await db.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'gasp' AND table_name = '${ds}' ORDER BY ordinal_position`)).rows.map((r) => r.column_name);
        const copy = cols.map((c) => `"${warehouseColumn(ds, c)}"`).join(", ");
        const diff = async (a: string, b: string) => Number((await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM (${a} EXCEPT ALL ${b}) x`)).rows[0].n);
        const original = `SELECT ${cols.join(", ")} FROM gasp.${ds}`;
        const stored = `SELECT ${copy} FROM "${WAREHOUSE_SCHEMA}"."${WAREHOUSE_TABLES[ds]}"`;
        expect(await diff(original, stored), ds).toBe(0);
        expect(await diff(stored, original), ds).toBe(0);
        expect(Number((await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM gasp.${ds}`)).rows[0].n), ds).toBe(m.data[ds].rows);
      }
      await db.close();
    });

    it("every deployment script returns the case's expected rows", () => {
      for (const x of d.deployments.filter((y) => y.ost)) {
        const c = m.cases.find((y) => y.id === x.case)!;
        const text = files[at(x.ost!)];
        expect(text.split("\n").filter((l) => /\t|\s$|\r/.test(l)), x.ost).toEqual([]);
        expect(text, x.ost).toContain(`modelFile("gasp_conformance_${c.id}", "${x.applied!.split("/").pop()}");`);
        // The warehouse script creates only the copy, so nothing can fall back to the model's own tables.
        if (x.file.endsWith("warehouse.deployment.yaml")) expect(text, x.ost).not.toMatch(/CREATE (SCHEMA|TABLE) gasp/);
        const table = text.slice(text.lastIndexOf("\n|_} : string\n")).split("\n").filter((l) => l.startsWith("|") && !l.startsWith("|_}"));
        const value = Number(table[1].slice(1, -1).trim());
        expect(value, x.ost).toBeCloseTo(Number(c.expected[0].value), 6);
      }
    });

    it.skipIf(!uvAvailable())("apply.py reproduces every outcome and applied model byte for byte", async () => {
      const out = mkdtempSync(join(tmpdir(), "gasp-apply-test-"));
      try {
        for (const x of d.deployments) {
          const target = join(out, x.file.replace(/\//g, "_") + ".ossie.yaml");
          const args = [APPLY_PY, x.file, ...(x.catalog ? ["--catalog", "catalog.json"] : []), ...(x.applied ? ["--form", "view", "--out", target] : [])];
          const run = await runPython(join(CONFORMANCE_DIR, DEPLOY_DIR), args);
          expect(run.stdout, x.file).toBe(files[at(x.result)]);
          expect(run.code, x.file).toBe(x.outcome === "accept" ? 0 : 1);
          if (x.applied) expect(readFileSync(target, "utf-8"), x.file).toBe(files[at(x.applied)]);
        }
      } finally {
        rmSync(out, { recursive: true, force: true });
      }
    }, 300_000);

    it.skipIf(!uvAvailable())("the upstream ost runner reproduces every deployment script and each applied model validates", async () => {
      const scripts = d.deployments.filter((x) => x.ost).map((x) => at(x.ost!));
      const out = mkdtempSync(join(tmpdir(), "gasp-ost-deploy-test-"));
      try {
        const run = await runOst(CONFORMANCE_DIR, scripts, out);
        expect(run.passed, run.output.slice(-2000)).toBe(true);
        for (const k of scripts) expect(readFileSync(join(out, k), "utf-8"), k).toBe(files[k]);
      } finally {
        rmSync(out, { recursive: true, force: true });
      }
      for (const x of d.deployments.filter((y) => y.applied)) {
        const r = await validateUpstream(join(CONFORMANCE_DIR, at(x.applied!)), "model");
        expect(r.ok, `${x.applied}\n${r.output}`).toBe(true);
      }
    }, 300_000);
  });
});

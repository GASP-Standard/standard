import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { APPLY_PY, runPython } from "../src/ossie/ost.js";
import { uvAvailable } from "../src/ossie/validate.js";

// apply.py, the reference reading of the deployment proposal (apache/ossie #869) behind the
// deployment fixtures (src/ossie/conformance-deploy.ts), on a small model with
// the shapes GASP's own models lack: a computed field, a string literal, a
// function call and a quoted mixed-case identifier. Needs uv for its Python.

const MODEL = {
  version: "0.3.0.dev0",
  name: "sales",
  datasets: [
    {
      name: "orders",
      source: "sales.orders",
      fields: [
        { name: "net", expression: { sql: "gross - discount" } },
        { name: "label", expression: { sql: "CONCAT('gross', name)" } },
        { name: "shout", expression: { sql: "UPPER(name)" } },
        { name: "mixed", expression: { sql: "\"MixedCase\"" } },
      ],
    },
    { name: "big_orders", source: "SELECT * FROM sales.orders WHERE gross > 100", fields: [{ name: "gross", expression: { sql: "gross" } }] },
  ],
};

const deployment = (extra: Record<string, unknown> = {}, binding: Record<string, unknown> = {}) => ({
  version: "0.3.0.dev0",
  name: "sales_dev",
  semantic_model_ref: { name: "sales", iri: "model.yaml" },
  naming: "lower",
  sources: [{ dataset: "orders", source: { kind: "table", identifier: ["dev", "orders"] }, columns: { GROSS: "GROSS_AMT", MixedCase: "MixedCase" }, ...binding }],
  ...extra,
});

const CATALOG = { relations: [{ identifier: ["dev", "orders"], columns: ["GROSS_AMT", "discount", "name", "MixedCase"] }] };

async function apply(doc: unknown, args: string[] = [], model: unknown = MODEL): Promise<{ code: number | null; lines: string[]; applied?: Record<string, any> }> {
  const dir = mkdtempSync(join(tmpdir(), "gasp-apply-"));
  try {
    writeFileSync(join(dir, "model.yaml"), stringify(model));
    writeFileSync(join(dir, "deployment.yaml"), typeof doc === "string" ? doc : stringify(doc));
    writeFileSync(join(dir, "catalog.json"), JSON.stringify(CATALOG));
    const run = await runPython(dir, [APPLY_PY, "deployment.yaml", "--out", "applied.yaml", ...args]);
    let applied: Record<string, any> | undefined;
    try { applied = parse(readFileSync(join(dir, "applied.yaml"), "utf-8")); } catch { applied = undefined; }
    return { code: run.code, lines: run.stdout.trimEnd().split("\n"), applied };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const field = (applied: Record<string, any>, name: string) => applied.datasets[0].fields.find((f: { name: string }) => f.name === name).expression.sql;

// The model's derived dataset reads sales.orders by name, so every deployment of it carries a warning for that.
const BASE_ONLY = { ...MODEL, datasets: [MODEL.datasets[0]] };

describe.skipIf(!uvAvailable())("apply.py, the deployment reference reading", () => {
  it("substitutes stored names in the parsed expression, never in a literal or a function name", async () => {
    const r = await apply(deployment(), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(r.lines, r.lines.join("\n")).toEqual(["accept"]);
    expect(r.code).toBe(0);
    expect(r.applied!.datasets[0].source).toBe("\"dev\".\"orders\"");
    expect(field(r.applied!, "net")).toBe("\"GROSS_AMT\" - \"discount\"");
    expect(field(r.applied!, "label")).toBe("CONCAT('gross', \"name\")");
    expect(field(r.applied!, "shout")).toBe("UPPER(\"name\")");
    // A folding policy folds a quoted name too, so this one has its entry.
    expect(field(r.applied!, "mixed")).toBe("\"MixedCase\"");
  });

  it("folds a quoted name under lower or upper and keeps it under exact", async () => {
    const unmapped = (naming: string) => deployment({ naming }, { columns: { GROSS: "GROSS_AMT", DISCOUNT: "discount", NAME: "name" } });
    const lower = await apply(unmapped("lower"), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(lower.lines).toContain("reject stage 3 [orders, MixedCase] column MixedCase of orders resolves to mixedcase under naming lower, which dev.orders does not hold; it needs a columns entry");
    const upper = await apply(unmapped("upper"), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(upper.lines).toContain("reject stage 3 [orders, MixedCase] column MixedCase of orders resolves to MIXEDCASE under naming upper, which dev.orders does not hold; it needs a columns entry");
    const exact = await apply(unmapped("exact"), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(exact.lines, exact.lines.join("\n")).toEqual(["accept"]);
    expect(field(exact.applied!, "mixed")).toBe("\"MixedCase\"");
  });

  it("the view form leaves the expressions alone and projects each stored column under the name they use", async () => {
    const r = await apply(deployment(), ["--catalog", "catalog.json", "--form", "view"], BASE_ONLY);
    expect(r.lines).toEqual(["accept"]);
    expect(r.applied!.datasets[0].source).toBe("SELECT \"GROSS_AMT\" AS gross, \"discount\" AS discount, \"name\" AS name, \"MixedCase\" AS \"MixedCase\" FROM \"dev\".\"orders\"");
    expect(field(r.applied!, "net")).toBe("gross - discount");
  });

  it("checks a quoted mixed-case name against the catalog exactly", async () => {
    const r = await apply(deployment({}, { source: { kind: "table", identifier: ["dev", "orders"] }, columns: { GROSS: "GROSS_AMT", MixedCase: "MIXEDCASE" } }), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(r.lines[0]).toBe("reject");
    expect(r.lines.some((l) => l.startsWith("reject stage 3 [orders, MixedCase] columns entry MixedCase of orders names MIXEDCASE"))).toBe(true);
    expect(r.applied).toBeUndefined();
  });

  it("reads map keys in normalized form, so a lower-case key matches nothing and warns", async () => {
    const r = await apply(deployment({}, { columns: { gross: "GROSS_AMT" } }), [], BASE_ONLY);
    expect(r.lines).toContain("warn stage 2 [orders, gross] columns entry gross of orders matches no column its expressions name");
  });

  it("rejects a binding for a derived dataset", async () => {
    const doc = deployment();
    doc.sources.push({ dataset: "big_orders", source: { kind: "table", identifier: ["dev", "big"] }, columns: {} as never });
    const r = await apply(doc);
    expect(r.code).toBe(1);
    expect(r.lines).toContain("reject stage 2 [big_orders] binding for big_orders, a derived dataset: its source is a query in the model, and a deployment binds base datasets only");
  });

  it("accepts a deployment of a model whose derived query reads a table by name, and warns that the query still reads it", async () => {
    const r = await apply(deployment(), ["--catalog", "catalog.json"]);
    expect(r.code).toBe(0);
    expect(r.lines).toEqual(["accept", "warn stage 2 [big_orders, sales.orders] derived dataset big_orders reads sales.orders by name, the model's own source for orders; the binding of orders does not reach the query, which still reads sales.orders"]);
    expect(r.applied!.datasets[1].source).toBe("SELECT * FROM sales.orders WHERE gross > 100");
  });

  it("reads an identifier part written with a level as the plain name", async () => {
    // The fixtures write plain parts; #869 also allows { name, level } and the two must apply alike.
    const plain = await apply(deployment(), ["--catalog", "catalog.json"], BASE_ONLY);
    const labelled = await apply(deployment({}, { source: { kind: "table", identifier: [{ name: "dev", level: "schema" }, { name: "orders", level: "table" }] } }), ["--catalog", "catalog.json"], BASE_ONLY);
    expect(labelled.lines).toEqual(["accept"]);
    expect(labelled.applied).toEqual(plain.applied);
  });

  it("stays quiet on a table that is no dataset of the model and on a dataset bound to its own source", async () => {
    // The rule of apache/ossie #869 (2026-12-09): the warning is for a read that disagrees with a binding.
    const spine = { ...MODEL, datasets: [MODEL.datasets[0], { ...MODEL.datasets[1], source: "SELECT * FROM sales.calendar WHERE gross > 100" }] };
    expect((await apply(deployment(), ["--catalog", "catalog.json"], spine)).lines).toEqual(["accept"]);
    const own = deployment({}, { source: { kind: "table", identifier: ["sales", "orders"] } });
    expect((await apply(own)).lines.filter((l) => l.startsWith("warn") && l.includes("big_orders"))).toEqual([]);
  });

  it("rejects a naming policy it does not know and a document that is no deployment", async () => {
    expect((await apply(deployment({ naming: "snake" }), [], BASE_ONLY)).lines).toContain("reject stage 1 [naming] naming is 'snake'; this reading knows exact, upper and lower");
    expect((await apply({ name: "x", datasets: [] }, [], BASE_ONLY)).lines).toEqual(["reject", "reject stage 1 not a deployment document: it needs semantic_model_ref and sources"]);
  });

  it("exact is the default naming policy: the normalized name unchanged, upper case for a regular identifier", async () => {
    const doc = deployment();
    delete (doc as Record<string, unknown>).naming;
    const r = await apply(doc, ["--catalog", "catalog.json"], BASE_ONLY);
    expect(r.lines).toContain("reject stage 3 [orders, DISCOUNT] column DISCOUNT of orders resolves to DISCOUNT under naming exact, which dev.orders does not hold; it needs a columns entry");
  });
});

describe("deploymentProblems", async () => {
  const { deploymentProblems } = await import("../src/ossie/conformance-deploy.js");
  const spec = (expect: Record<string, unknown>) => ({ path: "x/deployment.yaml", caseId: "c", group: "rejections" as const, checks: "", row: "", text: "", catalog: true, expect: expect as never });

  it("holds apply.py's output to the outcome, the stage and the names a fixture expects", () => {
    const out = "reject\nreject stage 3 [subscription, MRR] columns entry MRR of subscription names MONTHLY_AMT\n";
    expect(deploymentProblems(spec({ outcome: "reject", stage: 3, names: ["subscription", "MRR"] }), out)).toEqual([]);
    expect(deploymentProblems(spec({ outcome: "reject", stage: 2, names: ["MRR"] }), out)).toEqual(["no rejection at stage 2"]);
    expect(deploymentProblems(spec({ outcome: "reject", stage: 3, names: ["ARR"] }), out)).toEqual(["no rejection names ARR"]);
    expect(deploymentProblems(spec({ outcome: "accept", names: [], warnings: 0 }), out)).toEqual(["outcome reject, expected accept"]);
    expect(deploymentProblems(spec({ outcome: "accept", names: [], warnings: 0 }), "accept\nwarn stage 2 [s, ARR] x\n")).toEqual(["1 warnings, expected 0"]);
    expect(deploymentProblems(spec({ outcome: "accept", names: [], warnings: 0 }), "accept\nsomething else\n")[0]).toMatch(/^unreadable line/);
  });
});

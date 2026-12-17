/**
 * The compile targets (src/targets/): the dialect emitter writes every direct
 * metric in each warehouse dialect, equal in value to the OSSIE_SQL_2026
 * expression on the fixture and free of each dialect's forbidden tokens; the
 * Snowflake writer turns the Acme adapter into a Cortex Analyst model whose
 * expressions run on Snowflake and whose staged views are the compiled
 * Snowflake sources; the Cube writer turns the fixture adapter into cubes whose
 * measures and staged queries give the canonical values on PGlite; the dbt
 * writer keys every composite-key table by a surrogate, and on PGlite its
 * models, its staged models and every metric rebuilt from its YAML give the
 * canonical values; the cohort table reaches each target as a table of its own
 * whose metrics sum its rows to the value the per-period staging gives; the
 * compile_target tool answers in each output shape.
 */
import type { PGlite } from "@electric-sql/pglite";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compileMetric, type CompileContext } from "../src/compile.js";
import { DIALECT, type DialectName } from "../src/dialect.js";
import { loadStandard } from "../src/loader.js";
import type { Adapter } from "../src/tools.js";
import { resolveCompany, type Company } from "../src/ossie/adapt.js";
import { compileModel, type CompiledModel } from "../src/ossie/company.js";
import { ACCOUNT_COHORTS } from "../src/ossie/cohorts.js";
import { directQuery, stagedValueQuery } from "../src/ossie/demo.js";
import { directExpressionFor, emitMetric, type EmitContext } from "../src/ossie/metrics.js";
import { exportModel, stagedSource } from "../src/ossie/model.js";
import { readGaspExtension, type OssieExtension } from "../src/ossie/types.js";
import { compileTarget, compileTargetFromText, withDatabase, type TargetResult } from "../src/targets/index.js";
import { aggregatesIn, DBT_DIR, SURROGATE_KEY } from "../src/targets/dbt.js";
import { targetModel, type TargetModel } from "../src/targets/common.js";
import { modelMetrics } from "../src/ossie/scope.js";
import { TOOL_TITLES, createServer } from "../src/server.js";
import { addOssieViews, adapter as fixtureAdapter, fixtureDb, scalar } from "./fixture-db.js";
import { columnName, TABLES } from "./fixture/generate.js";
import { acmeAdapter } from "./ossie-helpers.js";

const data = loadStandard();
const fields = Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f]));
const gaspDatasets = data.ontology!.datasets!;
const ctx: EmitContext = { fields, datasets: gaspDatasets, formulas: data.formulas! };
const acme: Adapter = acmeAdapter();
const reference = exportModel(data);
const refMetric = new Map(modelMetrics(reference.model).map((m) => [m.name, m.expression.sql!]));
const directKeys = Object.entries(reference.coverage).flatMap(([key, c]) => (c.kind === "direct" ? [{ key, name: c.ossieName }] : []));
const split = (key: string): [string, string | undefined] => { const [id, v] = key.split(":"); return [id, v]; };

const company = (a: Adapter): Company => {
  const c = resolveCompany(JSON.stringify(a), undefined, data);
  if ("error" in c) throw new Error(c.error);
  return c;
};
const target = (c: Company, opts: Parameters<typeof compileTarget>[2]): TargetResult => {
  const r = compileTarget(c, data, opts);
  if ("error" in r) throw new Error(r.error);
  return r;
};
const compiled = (c: Company, dialect: DialectName): CompiledModel => {
  const r = compileModel(c, data, { dialect });
  if ("error" in r) throw new Error(r.error);
  return r;
};

// OSSIE_SQL_2026 to Postgres: the date functions PGlite lacks (as ossie-company.test.ts does).
const toPostgres = (sql: string) => sql
  .replace(/DATEDIFF\(second, ([a-z_.]+), ([a-z_.]+)\)/g, "EXTRACT(EPOCH FROM ($2 - $1))")
  .replace(/DATEDIFF\(day, ([a-z_.]+), ([a-z_.]+)\)/g, "($2 - $1)")
  .replace(/\bMEDIAN\(/g, "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ");
// `user` is a reserved word in Postgres, so a query cannot qualify columns by that dataset name.
const reserved = (expression: string) => /\buser\./.test(expression);
const close = (a: number | null, b: number | null, key: string) => {
  if (a === null || b === null) expect(a, key).toBe(b);
  else expect(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), `${key}: ${a} vs ${b}`).toBe(true);
};
const period = { start: "2026-01-01", end: "2026-06-30" };
/** A staged dataset by its GASP extension: the per-period ones and the cohort table. */
const isStaged = (d: { nonportable_extensions?: OssieExtension[] }) => readGaspExtension(d.nonportable_extensions)?.staged === true;
const COHORTS = ACCOUNT_COHORTS.name;
/** The entries the cohort table serves: Ossie metric name to coverage key. */
const cohortEntries = new Map(Object.entries(reference.coverage).flatMap(([key, c]) => (c.kind === "staged" && c.cohortTable ? [[c.ossieName, key] as const] : [])));
const cctx: CompileContext = { fields, datasets: gaspDatasets, formulas: data.formulas! };
/** A served entry staged the general way over the reference tables, one row per period holding the value: what a target's sums over the cohort table must equal. */
const generalQuery = (name: string, only: (source: string) => string = (s) => s): string => {
  const [id, v] = split(cohortEntries.get(name)!);
  return stagedValueQuery("SUM(general.value)", "general", only(stagedSource(compileMetric(id, cctx, v).sql)), period);
};
/** The member field a served breakdown groups by, from the reference metric's GASP extension. */
const dimensionOf = (name: string): string | undefined =>
  readGaspExtension<{ gasp_breakdown?: string }>(modelMetrics(reference.model).find((m) => m.name === name)!.nonportable_extensions)?.gasp_breakdown;
/**
 * A served entry's expression summed over a target's cohort rows beside the
 * general staging. A breakdown is read group by group: the target's rows that
 * carry the value beside the general row for it.
 */
const compareServed = async (db: PGlite, name: string, expression: string, source: string): Promise<void> => {
  const dim = dimensionOf(name);
  const groups = dim ? (await db.query<{ g: string }>(`SELECT DISTINCT ${dim} AS g FROM (${source}) s WHERE ${dim} IS NOT NULL ORDER BY 1`)).rows.map((r) => r.g) : [undefined];
  if (dim) expect(groups.length, name).toBeGreaterThan(1);
  for (const g of groups) {
    const only = (sql: string) => (dim ? `SELECT * FROM (${sql}) one WHERE ${dim} = '${g}'` : sql);
    const got = await scalar(db, `SELECT ${stagedValueQuery(expression, COHORTS, only(source), period)}`);
    const want = await scalar(db, `SELECT ${generalQuery(name, only)}`);
    expect(want, `${name} ${g ?? ""}`).not.toBeNull();
    close(got, want, `${name} ${g ?? ""}`);
  }
};

describe("Dialect emitter", () => {
  it("leaves the OSSIE_SQL_2026 output unchanged when no dialect is set", () => {
    for (const { key, name } of directKeys) {
      const [id, v] = split(key);
      const e = emitMetric(id, ctx, v);
      expect(e.kind, key).toBe("direct");
      if (e.kind === "direct") expect(e.expression, key).toBe(refMetric.get(name));
      expect(emitMetric(id, { ...ctx, dialect: undefined }, v)).toEqual(e);
    }
  });

  it("writes snowflake, bigquery and databricks without FILTER or a forbidden token", () => {
    for (const d of ["snowflake", "bigquery", "databricks"] as const) {
      for (const { key } of directKeys) {
        const [id, v] = split(key);
        const x = directExpressionFor(id, ctx, d, v)!;
        expect(x, `${d} ${key}`).toBeDefined();
        expect(x, `${d} ${key}`).not.toContain("FILTER (WHERE");
        for (const token of DIALECT[d].forbidden) expect(x, `${d} ${key}`).not.toContain(token);
      }
    }
    expect(directExpressionFor("nrr", ctx, "snowflake")).toBeUndefined(); // staged
  });

  describe("postgres expressions equal the OSSIE_SQL_2026 ones on the fixture", () => {
    let db: PGlite;
    beforeAll(async () => { db = await fixtureDb(); await addOssieViews(db); }, 120_000);
    afterAll(async () => { await db?.close(); });

    it("every direct entry of the reference model", async () => {
      const failures: string[] = [];
      let n = 0;
      for (const { key, name } of directKeys) {
        const ossie = refMetric.get(name)!;
        if (reserved(ossie)) continue;
        const [id, v] = split(key);
        const pg = directExpressionFor(id, ctx, "postgres", v)!;
        expect(pg, key).not.toContain("FILTER (WHERE");
        try {
          const want = await scalar(db, `SELECT ${toPostgres(directQuery(ossie, gaspDatasets, fields, period))}`);
          const got = await scalar(db, `SELECT ${directQuery(pg, gaspDatasets, fields, period)}`);
          close(got, want, key);
          n++;
        } catch (e) {
          failures.push(`${key}: ${(e as Error).message.split("\n")[0]}`);
        }
      }
      expect(failures).toEqual([]);
      expect(n).toBeGreaterThan(150);
    }, 300_000);
  });
});

describe("Snowflake target: the Acme adapter", () => {
  const c = company(acme);
  const r = target(c, { target: "snowflake", database: "ACME_DW" });
  const doc = parse(r.files["semantic_model.yaml"]);
  const model = compiled(c, "snowflake");
  type Table = { name: string; base_table: Record<string, string>; primary_key?: { columns: string[] }; time_dimensions?: Array<{ name: string; expr: string }>; dimensions?: Array<{ name: string; expr: string }>; facts?: Array<{ name: string; expr: string }> };
  const tables = doc.tables as Table[];
  const metrics = doc.metrics as Array<{ name: string; expr: string }>;

  it("lists the metrics in the standard's order, whichever scope the model declares them in", () => {
    const names = Object.values(model.coverage).flatMap((cov) => (cov.kind === "direct" || cov.kind === "staged" ? [cov.ossieName] : []));
    expect(model.model.datasets.some((d) => d.metrics?.length)).toBe(true);
    expect(targetModel(model, data).metrics.map((m) => m.name)).toEqual(names);
  });

  it("writes every table with a three-part base table and its primary key", () => {
    expect(tables.map((t) => t.name).sort()).toEqual(model.model.datasets.map((d) => d.name).sort());
    for (const t of tables) {
      expect(Object.keys(t.base_table).sort(), t.name).toEqual(["database", "schema", "table"]);
      expect(t.base_table.database, t.name).toBe("ACME_DW");
      const d = model.model.datasets.find((x) => x.name === t.name)!;
      if (d.primary_key?.length) expect(t.primary_key?.columns, t.name).toEqual(d.primary_key);
    }
    expect(tables.find((t) => t.name === "subscription")!.base_table).toEqual({ database: "ACME_DW", schema: "BILLING", table: "SUBSCRIPTIONS" });
    expect(JSON.stringify(tables)).not.toMatch(/"definition"/);
  });

  it("writes every direct and staged metric in Snowflake SQL", () => {
    const want = Object.values(model.coverage).flatMap((x) => (x.kind === "direct" || x.kind === "staged" ? [x.ossieName] : []));
    expect(metrics.map((m) => m.name).sort()).toEqual(want.sort());
    expect(r.counts.direct + r.counts.staged).toBe(want.length);
    for (const m of metrics) {
      expect(m.expr, m.name).not.toContain("FILTER (WHERE");
      for (const token of DIALECT.snowflake.forbidden) expect(m.expr, m.name).not.toContain(token);
    }
    expect(metrics.find((m) => m.name === "gasp_mrr")!.expr).toBe("COALESCE(SUM(CASE WHEN subscription.subscription_status = 'active' THEN subscription.mrr END), 0)");
    expect(metrics.find((m) => m.name === "gasp_arr_o")!.expr).toBe("SUM(gasp_staged_gasp_arr_o.value)");
    expect(tables.find((t) => t.name === "gasp_staged_gasp_arr_o")!.base_table).toEqual({ database: "ACME_DW", schema: "BILLING", table: "GASP_STAGED_GASP_ARR_O" });
  });

  it("writes the cohort table as a table of its own, its metrics plain sums over its facts", () => {
    const t = tables.find((x) => x.name === COHORTS)!;
    expect(t.base_table).toEqual({ database: "ACME_DW", schema: "BILLING", table: COHORTS.toUpperCase() });
    expect(t.primary_key).toEqual({ columns: ["period_start", ACCOUNT_COHORTS.cohort.key] });
    expect(t.time_dimensions!.map((f) => f.name)).toEqual(["period_start", "period_end"]);
    // The segment each customer held on the cohort's day is a dimension, which the two breakdowns slice by.
    expect(t.dimensions!.map((f) => f.name)).toEqual([ACCOUNT_COHORTS.cohort.key, "segment"]);
    expect(metrics.find((m) => m.name === "gasp_nrr_by_segment")!.expr).toBe(metrics.find((m) => m.name === "gasp_nrr")!.expr);
    const facts = new Set(t.facts!.map((f) => f.name));
    const served = metrics.filter((m) => m.expr.includes(`${COHORTS}.`));
    expect(served.map((m) => m.name).sort()).toEqual([...cohortEntries.keys()].sort());
    const read = new Set<string>();
    for (const m of served) {
      // Sums of the table's facts with arithmetic, the double cast and the zero guard around them.
      expect(m.expr.replace(new RegExp(`SUM\\(${COHORTS}\\.(\\w+)\\)`, "g"), (_, col: string) => { read.add(col); return "x"; }), m.name).toMatch(/^[x\s()+\-/,0]*(?:CAST|AS DOUBLE|NULLIF|[x\s()+\-/,0])*$/);
    }
    expect([...read].sort()).toEqual([...facts].sort());
    expect(metrics.find((m) => m.name === "gasp_nrr")!.expr).toBe(`(CAST((((SUM(${COHORTS}.opening_mrr) + SUM(${COHORTS}.expansion_mrr)) - SUM(${COHORTS}.contraction_mrr)) - SUM(${COHORTS}.churned_mrr)) AS DOUBLE) / NULLIF(SUM(${COHORTS}.opening_mrr), 0))`);
    expect(metrics.find((m) => m.name === "gasp_grr_per_customer")!.expr).toBe(`(CAST(SUM(${COHORTS}.retained_mrr) AS DOUBLE) / NULLIF(SUM(${COHORTS}.opening_mrr), 0))`);
  });

  it("carries Acme's recode and cents division as field expressions", () => {
    const all = (t: Table) => [...(t.time_dimensions ?? []), ...(t.dimensions ?? []), ...(t.facts ?? [])];
    const sub = all(tables.find((t) => t.name === "subscription")!);
    expect(sub.find((f) => f.name === "mrr")!.expr).toBe("mrr_cents / 100");
    const ev = all(tables.find((t) => t.name === "revenue_event")!);
    expect(ev.find((f) => f.name === "event_type")!.expr).toMatch(/^CASE WHEN movement_type = 'upgrade' THEN 'expansion'/);
    expect(tables.find((t) => t.name === "subscription")!.time_dimensions!.map((f) => f.name)).toContain("snapshot_date");
  });

  it("writes one view per staged dataset, each the compiled Snowflake source", () => {
    const sql = r.files["staged_views.sql"];
    const views = new Map([...sql.matchAll(/CREATE OR REPLACE VIEW ([\w.]+) AS\n([\s\S]*?);\n(?=\n|$)/g)].map((m) => [m[1], m[2]]));
    const staged = model.model.datasets.filter(isStaged);
    expect(views.size).toBe(staged.length);
    expect(views.has(`ACME_DW.BILLING.${COHORTS.toUpperCase()}`)).toBe(true);
    for (const d of staged) expect(views.get(`ACME_DW.BILLING.${d.name.toUpperCase()}`), d.name).toBe(d.source.replace(/\bbilling\./g, "ACME_DW.billing.").replace(/gasp\.period_spine/g, "ACME_DW.GASP.PERIOD_SPINE"));
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS ACME_DW.GASP.PERIOD_SPINE (period_start DATE, period_end DATE);");
    expect(r.notes.join(" ")).toMatch(/Cortex Analyst/);
    expect(r.notes.join(" ")).toMatch(/Run staged_views\.sql first/);
  });

  it("reads three-part tables in every view body when a database is given, compiled that way", () => {
    const sql = r.files["staged_views.sql"];
    const froms = [...sql.matchAll(/\bFROM\s+([A-Za-z_][\w$.]*)/g)].map((m) => m[1]);
    expect(froms.length).toBeGreaterThan(0);
    for (const t of froms) expect(t.split("."), t).toHaveLength(3);
    expect(sql).toContain("FROM ACME_DW.billing.subscriptions");
    expect(sql).toContain("FROM ACME_DW.GASP.PERIOD_SPINE p");
    const q = withDatabase(c, "ACME_DW");
    const three = compileModel(q.company, data, { dialect: "snowflake", spine: q.spine });
    if ("error" in three) throw new Error(three.error);
    const views = new Map([...sql.matchAll(/CREATE OR REPLACE VIEW ([\w.]+) AS\n([\s\S]*?);\n(?=\n|$)/g)].map((m) => [m[1], m[2]]));
    const staged = three.model.datasets.filter(isStaged);
    expect(views.size).toBe(staged.length);
    for (const d of staged) expect(views.get(`ACME_DW.BILLING.${d.name.toUpperCase()}`), d.name).toBe(d.source);
    // A given spine keeps three parts as written and gains the database at two.
    expect(withDatabase(c, "ACME_DW", "OTHER.analytics.periods").spine).toBe("OTHER.analytics.periods");
    expect(withDatabase(c, "ACME_DW", "analytics.periods").spine).toBe("ACME_DW.analytics.periods");
  });

  it("joins the mapped datasets as GASP declares them", () => {
    const rels = doc.relationships as Array<{ left_table: string; right_table: string; relationship_columns: Array<{ left_column: string; right_column: string }>; join_type: string; relationship_type: string }>;
    const rc = rels.find((x) => x.left_table === "revenue_event" && x.right_table === "customer")!;
    expect(rc.relationship_columns).toEqual([{ left_column: "customer_id", right_column: "customer_id" }, { left_column: "event_date", right_column: "snapshot_date" }]);
    expect(rc).toMatchObject({ join_type: "left_outer", relationship_type: "many_to_one" });
  });

  it("asks for a database when a source has two parts and none is given", () => {
    const bare = target(c, { target: "snowflake" });
    expect(bare.notes.join(" ")).toMatch(/pass database/);
    expect(compileTarget(c, data, { target: "snowflake", dialect: "bigquery" })).toHaveProperty("error");
  });
});

describe("Cube target: the fixture adapter on PGlite", () => {
  const c = company(fixtureAdapter as Adapter);
  const r = target(c, { target: "cube" });
  const model = compiled(c, "postgres");
  const cubes = new Map(Object.entries(r.files).filter(([p]) => p.startsWith("model/cubes/")).map(([, s]) => {
    const cube = parse(s).cubes[0];
    return [cube.name as string, cube];
  }));
  const viewFiles = Object.entries(r.files).filter(([p]) => p.startsWith("model/views/"));

  it("writes one cube per table and one view", () => {
    expect([...cubes.keys()].sort()).toEqual(model.model.datasets.map((d) => d.name).sort());
    expect(viewFiles).toHaveLength(1);
    expect(cubes.get("subscription").sql_table).toBe("gasp_subscriptions");
    const arr = cubes.get("gasp_staged_gasp_arr_o");
    expect(arr.measures).toEqual([expect.objectContaining({ name: "gasp_arr_o", sql: "{CUBE}.value", type: "sum" })]);
    expect(cubes.get("subscription").measures.find((m: { name: string }) => m.name === "gasp_mrr").sql).toBe("COALESCE(SUM(CASE WHEN {CUBE}.status = 'active' THEN {CUBE}.mrr END), 0)");
  });

  it("writes the cohort table as one cube keyed by period and customer, its measures sums over its own columns", () => {
    const cube = cubes.get(COHORTS);
    expect(cube.sql).toBe(model.model.datasets.find((d) => d.name === COHORTS)!.source);
    const dims = cube.dimensions as Array<{ name: string; sql: string; type: string; primary_key?: boolean }>;
    expect(dims.filter((d) => d.primary_key).map((d) => d.name)).toEqual(["period_start", ACCOUNT_COHORTS.cohort.key]);
    const measures = cube.measures as Array<{ name: string; sql: string; type: string }>;
    expect(measures.map((m) => m.name).sort()).toEqual([...cohortEntries.keys()].sort());
    const read = new Set<string>();
    for (const m of measures) {
      expect(m.type, m.name).toBe("number");
      for (const [, col] of m.sql.matchAll(/SUM\(\{CUBE\}\.(\w+)\)/g)) read.add(col);
      expect(m.sql.replace(/SUM\(\{CUBE\}\.\w+\)/g, "x"), m.name).not.toMatch(/\{|SUM|COALESCE/);
    }
    // The customer's segment follows the key as a string dimension; every amount column is read by a measure and each is a number dimension.
    expect(dims[3]).toMatchObject({ name: "segment", sql: "{CUBE}.segment", type: "string" });
    expect([...read].sort()).toEqual(dims.slice(4).map((d) => d.name).sort());
    for (const d of dims.slice(4)) expect(d, d.name).toMatchObject({ sql: `{CUBE}.${d.name}`, type: "number" });
    expect(measures.find((m) => m.name === "gasp_grr_per_customer")!.sql).toBe("(CAST(SUM({CUBE}.retained_mrr) AS DOUBLE PRECISION) / NULLIF(SUM({CUBE}.opening_mrr), 0))");
    const perPeriod = model.model.datasets.filter(isStaged).length - 1;
    expect(r.notes.join(" ")).toContain(`The ${perPeriod} staged cubes hold one row per reporting period`);
    expect(r.notes.join(" ")).toContain(`${COHORTS} holds one row per ${ACCOUNT_COHORTS.cohort.key} per reporting period`);
  });

  it("lists every cube reachable from the base along the joins, each with its path", () => {
    const view = parse(viewFiles[0][1]).views[0];
    const joins = (name: string): string[] => (cubes.get(name)?.joins ?? []).map((j: { name: string }) => j.name);
    const reach = new Set<string>();
    const walk = (n: string) => { if (reach.has(n)) return; reach.add(n); joins(n).forEach(walk); };
    walk("revenue_event");
    const entries = view.cubes as Array<{ join_path: string; prefix?: boolean }>;
    expect(new Set(entries.map((e) => e.join_path.split(".").pop()))).toEqual(reach);
    for (const e of entries) {
      const path = e.join_path.split(".");
      expect(path[0]).toBe("revenue_event");
      for (let i = 1; i < path.length; i++) expect(joins(path[i - 1]), e.join_path).toContain(path[i]);
      expect(e.prefix === true, e.join_path).toBe(path.length > 1);
    }
  });

  describe("values on the fixture rows, first half of 2026", () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await fixtureDb();
      await addOssieViews(db);
      await db.exec(`CREATE TABLE gasp.period_spine (period_start DATE, period_end DATE); INSERT INTO gasp.period_spine VALUES ('${period.start}', '${period.end}')`);
    }, 120_000);
    afterAll(async () => { await db?.close(); });
    const physical = { table: (ds: string) => TABLES[ds], date: (ds: string) => columnName(ds, gaspDatasets[ds].date) };

    it("every direct measure gives the canonical value", async () => {
      const failures: string[] = [];
      const checked: string[] = [];
      for (const [home, cube] of cubes) {
        for (const m of (cube.measures ?? []) as Array<{ name: string; sql: string; type: string }>) {
          if (m.type !== "number" || home === COHORTS) continue;
          const ossie = refMetric.get(m.name)!;
          if (reserved(ossie) || home === "user") continue;
          // {CUBE}.col is the home table's column; {other.col} the other table's, aliased by its dataset name.
          const sql = m.sql.replace(/\{CUBE\}\./g, `${home}.`).replace(/\{CUBE\.(\w+)\}/g, `${home}.$1`).replace(/\{(\w+)\.(\w+)\}/g, "$1.$2");
          try {
            const want = await scalar(db, `SELECT ${toPostgres(directQuery(ossie, gaspDatasets, fields, period))}`);
            const got = await scalar(db, `SELECT ${directQuery(sql, gaspDatasets, fields, period, physical)}`);
            close(got, want, m.name);
            checked.push(m.name);
          } catch (e) {
            failures.push(`${m.name}: ${(e as Error).message.split("\n")[0]}`);
          }
        }
      }
      expect(failures).toEqual([]);
      for (const name of ["gasp_mrr", "gasp_arr", "gasp_gross_margin", "gasp_new_mrr", "gasp_churned_mrr"]) expect(checked).toContain(name);
      expect(checked.length).toBeGreaterThan(150);
    }, 300_000);

    it("every cohort table measure sums the cube's rows to the value the per-period staging gives", async () => {
      const cube = cubes.get(COHORTS);
      for (const m of cube.measures as Array<{ name: string; sql: string }>) await compareServed(db, m.name, m.sql.replace(/\{CUBE\}\./g, `${COHORTS}.`), cube.sql);
    }, 120_000);

    it("every staged cube's query runs and returns the staged source's rows", async () => {
      const rows = async (source: string) => (await db.query<Record<string, unknown>>(`SELECT * FROM (${source}) s`)).rows
        .map((row) => JSON.stringify(Object.values(row))).sort();
      const staged = model.model.datasets.filter(isStaged);
      expect(staged.length).toBeGreaterThan(100);
      for (const d of staged) {
        const cube = cubes.get(d.name);
        expect(cube.sql, d.name).toBe(d.source);
        const got = await rows(cube.sql);
        expect(got.length, d.name).toBeGreaterThan(0);
        expect(got, d.name).toEqual(await rows(d.source));
      }
    }, 300_000);
  });
});

type DbtMeasure = { name: string; agg: string; expr: string; agg_params?: { percentile: number }; non_additive_dimension?: { name: string; window_choice: string } };
type DbtSemanticModel = { name: string; model: string; defaults?: { agg_time_dimension: string }; entities?: Array<{ name: string; type: string; expr: string }>; dimensions?: Array<{ name: string; type: string }>; measures?: DbtMeasure[] };
type DbtMetric = { name: string; type: "simple" | "ratio" | "derived"; type_params: { measure?: { name: string; fill_nulls_with?: number }; numerator?: string; denominator?: string; expr?: string; metrics?: Array<{ name: string }> } };
const dbtParts = (r: TargetResult) => ({
  semantic: parse(r.files[`${DBT_DIR}/_gasp__semantic_models.yml`]).semantic_models as DbtSemanticModel[],
  metrics: parse(r.files[`${DBT_DIR}/_gasp__metrics.yml`]).metrics as DbtMetric[],
});

/** A metric written back as SQL over `<semantic model>.<field>`, from the YAML alone (the target model only names each table's fields). */
function rebuild(name: string, tm: TargetModel, semantic: DbtSemanticModel[], metrics: DbtMetric[]): string {
  const dialect = DIALECT[tm.dialect];
  const fieldsOf = new Map(tm.tables.map((t) => [t.name, new Set(t.fields.map((f) => f.name))]));
  const measures = new Map(semantic.flatMap((sm) => (sm.measures ?? []).map((m) => [m.name, { sm: sm.name, m }] as const)));
  const byName = new Map(metrics.map((m) => [m.name, m]));
  const qualify = (expr: string, sm: string) => expr.split(/('(?:[^']|'')*')/).map((part, i) => (i % 2 ? part
    : part.replace(/(?<![\w.])([a-z_][a-z0-9_]*)\b(?!\s*[(.])/g, (w) => (fieldsOf.get(sm)?.has(w) ? `${sm}.${w}` : w)))).join("");
  const agg = (m: DbtMeasure, sm: string): string => {
    const e = qualify(m.expr, sm);
    switch (m.agg) {
      case "sum": return `SUM(${e})`;
      case "count": return `COUNT(${e})`;
      case "count_distinct": return `COUNT(DISTINCT ${e})`;
      case "average": return `AVG(${e})`;
      case "min": return `MIN(${e})`;
      case "max": return `MAX(${e})`;
      case "percentile": return dialect.percentile(m.agg_params!.percentile, e);
      default: return dialect.percentile(0.5, e);
    }
  };
  const sqlOf = (n: string): string => {
    const m = byName.get(n);
    if (!m) throw new Error(`no metric ${n}`);
    if (m.type === "simple") {
      const x = measures.get(m.type_params.measure!.name);
      if (!x) throw new Error(`no measure ${m.type_params.measure!.name}`);
      const a = agg(x.m, x.sm);
      return m.type_params.measure!.fill_nulls_with === 0 ? `COALESCE(${a}, 0)` : a;
    }
    if (m.type === "ratio") return `(${dialect.toDouble(sqlOf(m.type_params.numerator!))} / NULLIF(${sqlOf(m.type_params.denominator!)}, 0))`;
    for (const i of m.type_params.metrics!) if (!byName.has(i.name)) throw new Error(`${n} reads ${i.name}, which is not written`);
    return `(${m.type_params.expr!.replace(/\b[a-z0-9_]+__\d+(?:_filled)?\b/g, (x) => sqlOf(x))})`;
  };
  return sqlOf(name);
}

describe("dbt target", () => {
  describe("the Acme adapter", () => {
    const c = company(acme);
    const r = target(c, { target: "dbt" });
    const model = compiled(c, "snowflake");
    const { semantic, metrics } = dbtParts(r);

    it("writes a model per table, the sources and YAML that parses", () => {
      const models = Object.keys(r.files).filter((p) => p.endsWith(".sql"));
      expect(models).toHaveLength(model.model.datasets.length);
      for (const p of Object.keys(r.files)) expect(p.startsWith(`${DBT_DIR}/`), p).toBe(true);
      expect(semantic.map((s) => s.name).sort()).toEqual(model.model.datasets.filter((d) => d.name !== "gasp_period_spine").map((d) => d.name).sort());
      for (const s of semantic) expect(r.files[`${DBT_DIR}/${s.model.replace(/^ref\('(.+)'\)$/, "$1")}.sql`], s.name).toBeDefined();
      const sources = parse(r.files[`${DBT_DIR}/_gasp__sources.yml`]).sources as Array<{ name: string; schema: string; tables: Array<{ name: string }> }>;
      expect(sources.find((x) => x.name === "billing")!.tables.map((t) => t.name)).toContain("subscriptions");
      const sub = r.files[`${DBT_DIR}/gasp_subscription.sql`];
      expect(sub).toContain("mrr_cents / 100 AS mrr");
      expect(sub).toContain(`CAST(subscription_id AS VARCHAR) || '_' || CAST(snapshot_date AS VARCHAR) AS ${SURROGATE_KEY}`);
      expect(sub).toContain("FROM {{ source('billing', 'subscriptions') }}");
    });

    it("gives every semantic model one single-column primary entity, the surrogate key where the key is composite", () => {
      for (const s of semantic) {
        const d = model.model.datasets.find((x) => x.name === s.name)!;
        const primary = (s.entities ?? []).filter((e) => e.type === "primary");
        expect(primary, s.name).toHaveLength(1);
        expect(primary[0].expr, s.name).toMatch(/^[a-z_][a-z0-9_]*$/);
        if (d.primary_key!.length > 1) {
          expect(primary[0].expr, s.name).toBe(SURROGATE_KEY);
          expect(r.files[`${DBT_DIR}/${s.model.replace(/^ref\('(.+)'\)$/, "$1")}.sql`], s.name).toContain(`AS ${SURROGATE_KEY}`);
        }
      }
      for (const name of ["customer", "subscription", "invoice"]) expect(semantic.find((s) => s.name === name)!.entities![0]).toEqual({ name, type: "primary", expr: SURROGATE_KEY });
      // A foreign entity onto a snapshot builds the same key from its own join columns.
      expect(semantic.find((s) => s.name === "revenue_event")!.entities).toContainEqual({ name: "customer", type: "foreign", expr: "CAST(customer_id AS VARCHAR) || '_' || CAST(event_date AS VARCHAR)" });
      expect(semantic.find((s) => s.name === "subscription")!.defaults).toEqual({ agg_time_dimension: "snapshot_date" });
    });

    it("writes every direct and staged metric over measures that exist, with unique names", () => {
      const want = Object.values(model.coverage).flatMap((x) => (x.kind === "direct" || x.kind === "staged" ? [x.ossieName] : []));
      expect(metrics.filter((m) => !/__\d/.test(m.name)).map((m) => m.name).sort()).toEqual(want.sort());
      const measureNames = semantic.flatMap((s) => (s.measures ?? []).map((m) => m.name));
      expect(new Set(measureNames).size).toBe(measureNames.length);
      expect(new Set(metrics.map((m) => m.name)).size).toBe(metrics.length);
      for (const m of metrics) if (m.type === "simple") expect(measureNames, m.name).toContain(m.type_params.measure!.name);
      const mrr = metrics.find((m) => m.name === "gasp_mrr")!;
      expect(mrr.type_params.measure!.fill_nulls_with).toBe(0);
      const measure = semantic.find((s) => s.name === "subscription")!.measures!.find((m) => m.name === mrr.type_params.measure!.name)!;
      expect(measure).toEqual({ name: "gasp_mrr__1", agg: "sum", expr: "CASE WHEN subscription_status = 'active' THEN mrr END", non_additive_dimension: { name: "snapshot_date", window_choice: "max" } });
      expect(metrics.find((m) => m.name === "gasp_arpa")!.type).toBe("ratio");
      expect(metrics.find((m) => m.name === "gasp_arr_o")!.type_params.measure!.name).toBe("gasp_arr_o__value");
      expect(r.notes.join(" ")).toMatch(/composite key/);
      expect(r.notes.join(" ")).not.toMatch(/Left out/);
    });

    it("writes the cohort table as a model keyed by the surrogate, a sum measure per column and its metrics over them", () => {
      const file = r.files[`${DBT_DIR}/${COHORTS}.sql`];
      const d = model.model.datasets.find((x) => x.name === COHORTS)!;
      expect(file).toContain(`FROM (\n${d.source.trim()}\n) AS staged`);
      expect(file).toContain(`CAST(staged.period_start AS VARCHAR) || '_' || CAST(staged.${ACCOUNT_COHORTS.cohort.key} AS VARCHAR) AS ${SURROGATE_KEY}`);
      const s = semantic.find((x) => x.name === COHORTS)!;
      expect(s.model).toBe(`ref('${COHORTS}')`);
      expect(s.entities).toEqual([{ name: COHORTS, type: "primary", expr: SURROGATE_KEY }]);
      expect(s.defaults).toEqual({ agg_time_dimension: "period_start" });
      // One measure per column summed, each column once, whichever metric reads it first.
      const columns = d.fields!.slice(4).map((f) => f.name);
      expect(s.measures!.map((m) => m.expr).sort()).toEqual([...columns].sort());
      // The customer's segment is a categorical dimension of the model, there for the two breakdowns.
      expect(d.fields![3].name).toBe("segment");
      expect(s.dimensions).toContainEqual(expect.objectContaining({ name: "segment", type: "categorical" }));
      for (const m of s.measures!) expect(m, m.name).toEqual({ name: m.name, agg: "sum", expr: m.expr });
      const nrr = metrics.find((m) => m.name === "gasp_nrr")!;
      expect(nrr.type).toBe("derived");
      expect(nrr.type_params.expr).toBe("(CAST((((gasp_nrr__1 + gasp_nrr__2) - gasp_nrr__3) - gasp_nrr__4) AS DOUBLE) / NULLIF(gasp_nrr__1, 0))");
      expect(nrr.type_params.metrics!.map((m) => m.name)).toEqual(["gasp_nrr__1", "gasp_nrr__2", "gasp_nrr__3", "gasp_nrr__4"]);
      const names = new Set(s.measures!.map((m) => m.name));
      for (const name of cohortEntries.keys()) {
        const m = metrics.find((x) => x.name === name)!;
        expect(m, name).toBeDefined();
        const inputs = m.type === "ratio" ? [m.type_params.numerator!, m.type_params.denominator!] : (m.type_params.metrics ?? []).map((x) => x.name);
        expect(inputs.length, name).toBeGreaterThan(0);
        for (const i of inputs) expect(names.has(metrics.find((x) => x.name === i)!.type_params.measure!.name), `${name} ${i}`).toBe(true);
      }
    });

    it("writes snowflake, bigquery and databricks without FILTER or a forbidden token", () => {
      for (const d of ["snowflake", "bigquery", "databricks"] as const) {
        const x = target(c, { target: "dbt", dialect: d });
        expect(x.model.dialect).toBe(d);
        for (const [p, s] of Object.entries(x.files)) {
          expect(s, `${d} ${p}`).not.toContain("FILTER (WHERE");
          for (const token of DIALECT[d].forbidden) expect(s, `${d} ${p}`).not.toContain(token);
        }
        expect(x.files[`${DBT_DIR}/gasp_subscription.sql`]).toContain(DIALECT[d].toText("subscription_id"));
      }
    });
  });

  it("splits each aggregate with its COALESCE, DISTINCT and percentile", () => {
    const a = aggregatesIn("(CAST(COALESCE(SUM(CASE WHEN t.x = 'a,(b' THEN t.y END), 0) AS DOUBLE PRECISION) / NULLIF(COUNT(DISTINCT t.id), 0))");
    expect(a.map((x) => [x.agg, x.expr, x.fill])).toEqual([["sum", "CASE WHEN t.x = 'a,(b' THEN t.y END", 0], ["count_distinct", "t.id", undefined]]);
    expect(aggregatesIn("PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY t.ms) * 2")[0]).toMatchObject({ agg: "percentile", expr: "t.ms", percentile: { p: 0.99 } });
    expect(aggregatesIn("APPROX_QUANTILES(t.ms, 1000)[OFFSET(500)]")[0]).toMatchObject({ agg: "percentile", expr: "t.ms", percentile: { p: 0.5, approximate: true } });
    expect(aggregatesIn("COALESCE(t.a, 0) + MAX(t.b)").map((x) => x.agg)).toEqual(["max"]);
  });

  describe("the fixture adapter on PGlite", () => {
    const c = company(fixtureAdapter as Adapter);
    const r = target(c, { target: "dbt" });
    const model = compiled(c, "postgres");
    const { semantic, metrics } = dbtParts(r);
    let db: PGlite;
    beforeAll(async () => {
      db = await fixtureDb();
      await addOssieViews(db);
      await db.exec(`CREATE TABLE gasp.period_spine (period_start DATE, period_end DATE); INSERT INTO gasp.period_spine VALUES ('${period.start}', '${period.end}'); CREATE SCHEMA dbt`);
      // Each model as a view in schema dbt; a source() call resolves to the table it names (each source is named after its schema here).
      for (const [p, sql] of Object.entries(r.files)) {
        if (!p.endsWith(".sql")) continue;
        const body = sql.replace(/\{\{ source\('([^']+)', '([^']+)'\) \}\}/g, "$1.$2");
        await db.exec(`CREATE VIEW dbt.${p.slice(DBT_DIR.length + 1, -4)} AS ${body}`);
      }
    }, 120_000);
    afterAll(async () => { await db?.close(); });

    it("every surrogate-key model keeps every source row with a key that is never null and distinct per key", async () => {
      const stagedNames = new Set(model.model.datasets.filter(isStaged).map((d) => d.name));
      const keyed = semantic.filter((s) => s.entities?.[0]?.expr === SURROGATE_KEY && !stagedNames.has(s.name));
      expect(keyed.length).toBeGreaterThan(25);
      for (const s of keyed) {
        const view = `dbt.gasp_${s.name}`;
        const [row] = (await db.query<{ n: number; k: number; nulls: number }>(`SELECT COUNT(*)::int AS n, COUNT(DISTINCT ${SURROGATE_KEY})::int AS k, COUNT(*) FILTER (WHERE ${SURROGATE_KEY} IS NULL)::int AS nulls FROM ${view}`)).rows;
        expect(row.n, s.name).toBe(await scalar(db, `SELECT COUNT(*) FROM ${TABLES[s.name]}`));
        expect(row.nulls, s.name).toBe(0);
        const pk = model.model.datasets.find((d) => d.name === s.name)!.primary_key!;
        expect(row.k, s.name).toBe(await scalar(db, `SELECT COUNT(*) FROM (SELECT DISTINCT ${pk.join(", ")} FROM ${view}) x`));
      }
    }, 120_000);

    it("every staged model is its compiled source and returns the same rows", async () => {
      const rows = async (source: string) => (await db.query<Record<string, unknown>>(`SELECT * FROM (${source}) s`)).rows.map((row) => JSON.stringify(Object.values(row))).sort();
      const staged = model.model.datasets.filter(isStaged);
      expect(staged.length).toBeGreaterThan(100);
      expect(staged.map((d) => d.name)).toContain(COHORTS);
      let wrapped = 0;
      for (const d of staged) {
        const file = r.files[`${DBT_DIR}/${d.name}.sql`];
        const columns = (d.fields ?? []).map((f) => f.name).join(", ");
        if (d.primary_key!.length > 1) {
          // A breakdown: the compiled source inside, the surrogate around it, one key per period and group.
          wrapped++;
          expect(file, d.name).toContain(`FROM (\n${d.source.trim()}\n) AS staged`);
          const [k] = (await db.query<{ n: number; k: number }>(`SELECT COUNT(*)::int AS n, COUNT(DISTINCT ${SURROGATE_KEY})::int AS k FROM dbt.${d.name}`)).rows;
          expect(k.k, d.name).toBe(k.n);
        } else expect(file.split("\n").slice(1).join("\n").trim(), d.name).toBe(d.source.trim());
        expect(await rows(`SELECT ${columns} FROM dbt.${d.name}`), d.name).toEqual(await rows(`SELECT ${columns} FROM (${d.source}) src`));
        expect((await rows(`SELECT ${columns} FROM dbt.${d.name}`)).length, d.name).toBeGreaterThan(0);
      }
      expect(wrapped).toBeGreaterThan(0);
    }, 300_000);

    it("every cohort table metric rebuilt from the YAML sums the model's rows to the value the per-period staging gives", async () => {
      for (const name of cohortEntries.keys()) {
        const sql = rebuild(name, r.model, semantic, metrics);
        expect(sql, name).toContain(`SUM(${COHORTS}.`);
        await compareServed(db, name, sql, `SELECT * FROM dbt.${COHORTS}`);
      }
    }, 120_000);

    it("every direct metric rebuilt from the YAML gives the canonical value over the models", async () => {
      const physical = { table: (ds: string) => `dbt.gasp_${ds}`, date: (ds: string) => columnName(ds, gaspDatasets[ds].date) };
      const failures: string[] = [];
      const checked: string[] = [];
      const direct = new Set(Object.values(model.coverage).flatMap((x) => (x.kind === "direct" ? [x.ossieName] : [])));
      for (const m of metrics) {
        if (!direct.has(m.name)) continue;
        const ossie = refMetric.get(m.name)!;
        if (reserved(ossie)) continue;
        try {
          const sql = rebuild(m.name, r.model, semantic, metrics);
          const want = await scalar(db, `SELECT ${toPostgres(directQuery(ossie, gaspDatasets, fields, period))}`);
          const got = await scalar(db, `SELECT ${directQuery(sql, gaspDatasets, fields, period, physical)}`);
          close(got, want, m.name);
          checked.push(m.name);
        } catch (e) {
          failures.push(`${m.name}: ${(e as Error).message.split("\n")[0]}`);
        }
      }
      expect(failures).toEqual([]);
      for (const name of ["gasp_mrr", "gasp_arr", "gasp_gross_margin", "gasp_arpa", "gasp_new_mrr"]) expect(checked).toContain(name);
      expect(checked.length).toBeGreaterThan(150);
    }, 300_000);
  });
});

describe("compile_target", () => {
  const text = JSON.stringify(acme);

  it("answers in each output shape", () => {
    const full = compileTargetFromText(text, undefined, data, { target: "snowflake", database: "ACME_DW" });
    for (const h of ["# GASP metrics for Snowflake (Cortex Analyst semantic model): Acme SaaS", "**Written:**", "## Notes", "## Left out: unmapped", "## Files", "### semantic_model.yaml", "```yaml", "### staged_views.sql", "```sql"]) expect(full).toContain(h);
    const files = compileTargetFromText(text, undefined, data, { target: "snowflake", database: "ACME_DW", output: "files" });
    expect(files.startsWith("### semantic_model.yaml\n\nname: Acme SaaS semantic model")).toBe(true);
    expect(files).not.toContain("## Notes");
    const report = compileTargetFromText(text, undefined, data, { target: "snowflake", output: "report" });
    expect(report).toContain("**Written:**");
    expect(report).not.toContain("## Files");
    expect(compileTargetFromText(text, undefined, data, { target: "snowflake", metrics: "MRR", output: "report" })).toContain("**Written:** 1 metric (1 direct, 0 staged)");
    expect(compileTargetFromText(text, undefined, data, { target: "looker" as never })).toMatch(/Unknown target/);
    expect(compileTargetFromText(text, undefined, data, { target: "dbt", metrics: "MRR", output: "files" })).toContain(`### ${DBT_DIR}/_gasp__metrics.yml`);
    expect(compileTargetFromText(text, undefined, data, { target: "cube", metrics: "nope" })).toMatch(/not a metric/);
  });

  it("writes Cube for Acme in Snowflake SQL with the two-part source", () => {
    const r = target(company(acme), { target: "cube", database: "ACME_DW" });
    expect(r.model.dialect).toBe("snowflake");
    const sub = parse(r.files["model/cubes/subscription.yml"]).cubes[0];
    expect(sub.sql_table).toBe("billing.subscriptions");
    expect(sub.measures.find((m: { name: string }) => m.name === "gasp_mrr").sql).toBe("COALESCE(SUM(CASE WHEN {CUBE}.subscription_status = 'active' THEN {CUBE.mrr} END), 0)");
    expect(sub.dimensions.find((d: { name: string }) => d.name === "mrr").sql).toBe("mrr_cents / 100");
    expect(r.notes.join(" ")).toMatch(/database ACME_DW is not needed/);
    for (const [p, s] of Object.entries(r.files)) {
      expect(s, p).not.toContain("FILTER (WHERE");
      for (const token of DIALECT.snowflake.forbidden) expect(s, p).not.toContain(token);
    }
  });

  it("is listed by the server with its title and read-only annotations", async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createServer().connect(serverSide);
    const client = new Client({ name: "test", version: "0" });
    await client.connect(clientSide);
    const { tools } = await client.listTools();
    const t = tools.find((x) => x.name === "compile_target")!;
    expect(t.title).toBe(TOOL_TITLES.compile_target);
    expect(t.annotations).toMatchObject({ title: TOOL_TITLES.compile_target, readOnlyHint: true, destructiveHint: false });
    const res = await client.callTool({ name: "compile_target", arguments: { adapter: JSON.stringify(acme), target: "cube", metrics: "MRR", output: "files" } });
    expect((res.content as Array<{ text: string }>)[0].text).toContain("### model/cubes/subscription.yml");
    await client.close();
  });
});

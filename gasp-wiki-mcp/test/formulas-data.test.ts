import { describe, it, expect, beforeAll } from "vitest";
import { derivationPairs, CREDIT_SOURCE_FIELDS } from "../src/cel.js";
import { readinessChecks } from "../src/checks.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadStandard, metricFormulaId, isMetricStub } from "../src/loader.js";
import { parseFormula, analyzeFormula, validateFormula } from "../src/formula.js";
import { compileMetric, resolveBreakdown } from "../src/compile.js";
import { DIALECT, DIALECTS } from "../src/dialect.js";
import type { StandardData, MetricFormula, OntologyData, BreakdownSpec } from "../src/types.js";

/** The "field.<id>" reference of a field breakdown spec; undefined for a bucketed spec or a wrong shape. */
const breakdownRef = (b: BreakdownSpec): string | undefined => {
  if (typeof b === "string") return b;
  if (!b || typeof b !== "object" || !("field" in b) || typeof b.field !== "string") return undefined;
  if (Object.keys(b).some((k) => k !== "field" && k !== "total") || (b.total !== undefined && typeof b.total !== "boolean")) return undefined;
  return b.field;
};
const isBucketed = (b: BreakdownSpec): b is Extract<BreakdownSpec, { expression: string }> => !!b && typeof b === "object" && "expression" in b;
/** The output column a breakdown compiles to: the field id, or a bucketed breakdown's name (`bucket` at entry level). */
const columnOf = (b: BreakdownSpec, name?: string): string | undefined => (isBucketed(b) ? name ?? "bucket" : breakdownRef(b)?.slice(6));
/** Shape problems of a breakdown spec: the field exists, or the bucketed form passes the compiler's checks. */
const specProblem = (b: BreakdownSpec, fields: Set<string>, ctx: { fields: Record<string, any>; datasets: Record<string, any> }, name?: string): string | undefined => {
  if (isBucketed(b)) {
    try { resolveBreakdown(b, ctx, "check", name); return undefined; } catch (e) { return (e as Error).message; }
  }
  const r = breakdownRef(b);
  return r && r.startsWith("field.") && fields.has(r.slice(6)) ? undefined : `want "field.<id>", { "field": "field.<id>", "total": true } or { "expression", "buckets", "total" }`;
};

// standard/formulas.json is the canonical, machine-readable formula layer.
// Every expression must parse, resolve against the ontology, and agree with
// the hand-maintained structuredFormulas the traversal tools read.

let data: StandardData;
let entries: Array<[string, MetricFormula]>;
let metricIds: Set<string>;

const UNITS = ["currency", "percent", "ratio", "count", "days", "months", "hours", "minutes", "milliseconds", "score"];

/** Every expression in an entry: the main formula, O/M forms and variants. */
const expressions = (f: MetricFormula): Array<[string, string]> => [
  ...(f.formula ? [["formula", f.formula] as [string, string]] : []),
  ...Object.entries(f.forms ?? {}).map(([k, v]) => [`forms.${k}`, v!] as [string, string]),
  ...Object.entries(f.variants ?? {}).map(([k, v]) => [`variants.${k}`, v] as [string, string]),
];

beforeAll(() => {
  data = loadStandard();
  entries = Object.entries(data.formulas ?? {});
  metricIds = new Set(data.metrics.map((m) => metricFormulaId(data, m)));
});

describe("formulas.json", () => {
  it("loads", () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it("keys every entry by a real metric's formula id", () => {
    expect(entries.map(([id]) => id).filter((id) => !metricIds.has(id))).toEqual([]);
  });

  it("gives each entry either a formula with a unit, or a notComputable reason", () => {
    const bad = entries.filter(([, f]) =>
      f.formula ? !UNITS.includes(f.unit ?? "") || !!f.notComputable : !f.notComputable || !!f.forms || !!f.variants,
    );
    expect(bad.map(([id]) => id)).toEqual([]);
  });

  it("parses and validates every expression against ontology fields and metric ids", () => {
    const flds = data.ontology!.fields!;
    const ctx = {
      fields: new Set(flds.map((f) => f.id)),
      metrics: metricIds,
      forms: Object.fromEntries(entries.map(([id, f]) => [id, Object.keys(f.forms ?? {})])),
      enums: Object.fromEntries(flds.filter((f) => f.values).map((f) => [f.id, f.values!])),
      datasets: Object.fromEntries(flds.map((f) => [f.id, f.datasets ?? []])),
    };
    const failures: string[] = [];
    for (const [id, f] of entries) {
      for (const [where, src] of expressions(f)) {
        try {
          for (const e of validateFormula(parseFormula(src), ctx)) failures.push(`${id} ${where}: ${e}`);
        } catch (e) {
          failures.push(`${id} ${where}: ${(e as Error).message}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("has no circular metric references", () => {
    const deps = new Map(entries.filter(([, f]) => f.formula).map(([id, f]) => [id, analyzeFormula(parseFormula(f.formula!)).metricRefs]));
    const cycles: string[] = [];
    const visit = (id: string, path: string[]) => {
      if (path.includes(id)) { cycles.push([...path, id].join(" → ")); return; }
      for (const d of deps.get(id) ?? []) visit(d, [...path, id]);
    };
    for (const id of deps.keys()) visit(id, []);
    expect(cycles).toEqual([]);
  });

  it("gives every non-stub metric its own formula id", () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const m of data.metrics.filter((m) => !isMetricStub(m))) {
      const id = metricFormulaId(data, m);
      if (seen.has(id)) dupes.push(`${id}: ${seen.get(id)} and ${m.department}`);
      seen.set(id, m.department);
    }
    expect(dupes).toEqual([]);
  });

  it("every field belongs to a declared dataset and every enum field declares values", () => {
    const ds = data.ontology!.datasets!;
    const bad = data.ontology!.fields!.filter((f) => !f.datasets?.length || f.datasets.some((d) => !ds[d]) || (f.type === "enum") !== !!f.values);
    expect(bad.map((f) => f.id)).toEqual([]);
  });

  it("references every field at least once, except keys, dates, CEL ledger and derivation fields and dimensions", () => {
    const used = new Set(entries.flatMap(([, f]) => expressions(f).flatMap(([, src]) => analyzeFormula(parseFormula(src)).fieldRefs)));
    for (const [, f] of entries) {
      for (const b of [f.breakdown, ...Object.values(f.breakdowns ?? {})]) {
        if (b === undefined) continue;
        if (isBucketed(b)) analyzeFormula(parseFormula(b.expression)).fieldRefs.forEach((x) => used.add(x));
        else used.add((breakdownRef(b) ?? "").replace(/^field\./, ""));
      }
    }
    const ds = data.ontology!.datasets!;
    // The fields the CEL derivations read (src/cel.ts) exist for the derivations, not for a formula:
    // the invoice ledger for Revenue_Events and the usage records for the overage Credit_Events.
    const derivation = new Set<string>([...derivationPairs({ source: "invoice" }).map(([f]) => f), ...CREDIT_SOURCE_FIELDS]);
    const structural = (f: NonNullable<OntologyData["fields"]>[number]) =>
      f.dimension || f.id === "currency" || derivation.has(f.id) || (f.datasets ?? []).some((d) => ds[d]?.key === f.id || ds[d]?.date === f.id || !!ds[d]?.cel);
    // A readiness check is a reader too: MRR continuity holds mrr_start to the previous snapshot's mrr.
    for (const c of readinessChecks(data)) for (const p of c.placeholders) used.add(p.split("@")[0]);
    // mrr_end lost its one reader when per-customer GRR moved to MRR at the period's start and end
    // (2026-12-16). Retiring it changes the adapter format and the conformance data, so it waits (TODO.md).
    const retiring = new Set(["mrr_end"]);
    const unused = data.ontology!.fields!.filter((f) => !used.has(f.id) && !structural(f) && !retiring.has(f.id)).map((f) => f.id);
    expect(unused).toEqual([]);
  });

  it("covers every metric with a formula or a notComputable reason", () => {
    const ids = data.metrics.filter((m) => !isMetricStub(m)).map((m) => metricFormulaId(data, m));
    expect(ids.filter((id) => !data.formulas![id])).toEqual([]);
  });

});

// temporalMapping gives every formula entry a temporal semantic (grain, frequency,
// aggregation); get_data_requirements and the Cypher export read it.
describe("temporal semantics", () => {
  const ontology = JSON.parse(readFileSync(join(new URL(".", import.meta.url).pathname, "..", "..", "standard", "ontology.json"), "utf-8"));
  const mapping: Record<string, string> = ontology.temporalMapping;
  const semantics: Record<string, Record<string, string>> = ontology.temporalSemantics;
  const AGGREGATIONS = ["snapshot", "aggregate", "event", "cohort", "window", "to_date"];

  it("maps every formula id", () => {
    expect(entries.map(([id]) => id).filter((id) => !mapping[id])).toEqual([]);
  });

  it("maps only formula ids", () => {
    const ids = new Set(entries.map(([id]) => id));
    expect(Object.keys(mapping).filter((id) => !ids.has(id))).toEqual([]);
  });

  it("points every mapping at a declared semantic", () => {
    expect(Object.entries(mapping).filter(([, s]) => !semantics[s])).toEqual([]);
  });

  it("uses every semantic", () => {
    const used = new Set(Object.values(mapping));
    expect(Object.keys(semantics).filter((s) => !used.has(s))).toEqual([]);
  });

  it("gives each semantic a grain, a frequency and a known aggregation", () => {
    const bad = Object.entries(semantics).filter(([, t]) => !t.grain || !t.frequency || !AGGREGATIONS.includes(t.aggregation));
    expect(bad.map(([s]) => s)).toEqual([]);
  });
});

// A breakdown entry compiles once per value of its field (src/compile.ts).
describe("breakdowns", () => {
  it("names an existing field, as field.<id>, in every breakdown", () => {
    const fields = new Set(data.ontology!.fields!.map((f) => f.id));
    const ctx = { fields: Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f])), datasets: data.ontology!.datasets! };
    const bad = entries.filter(([, f]) => f.breakdown !== undefined && specProblem(f.breakdown, fields, ctx));
    expect(bad.map(([id, f]) => `${id}: ${JSON.stringify(f.breakdown)}: ${specProblem(f.breakdown!, fields, ctx)}`)).toEqual([]);
  });

  it("names an existing field, as field.<id>, in every named breakdown, and no name clashes with a form or variant", () => {
    const fields = new Set(data.ontology!.fields!.map((f) => f.id));
    const ctx = { fields: Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f])), datasets: data.ontology!.datasets! };
    const bad: string[] = [];
    for (const [id, f] of entries) {
      for (const [name, spec] of Object.entries(f.breakdowns ?? {})) {
        const problem = specProblem(spec, fields, ctx, name);
        if (problem) bad.push(`${id}.breakdowns.${name}: ${JSON.stringify(spec)}: ${problem}`);
        if ((f.forms as Record<string, string> | undefined)?.[name] || f.variants?.[name]) bad.push(`${id}.breakdowns.${name}: clashes with a form or variant`);
        if (!f.formula) bad.push(`${id}.breakdowns.${name}: entry has no main formula`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("compiles every named breakdown like a variant, grouped by its field", () => {
    const ctx = { fields: Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f])), datasets: data.ontology!.datasets!, formulas: data.formulas! };
    const failures: string[] = [];
    for (const [id, f] of entries) {
      for (const [name, spec] of Object.entries(f.breakdowns ?? {})) {
        try {
          const c = compileMetric(id, ctx, name);
          if (c.breakdown?.field !== columnOf(spec, name)) failures.push(`${id}:${name}: compiled breakdown ${c.breakdown?.field}`);
        } catch (e) {
          failures.push(`${id}:${name}: ${(e as Error).message}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("compiles every breakdown entry, grouping each aggregate not under total() on a dataset that carries the field", () => {
    const ctx = { fields: Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f])), datasets: data.ontology!.datasets!, formulas: data.formulas! };
    const breakdowns = entries.filter(([, f]) => f.breakdown);
    expect(breakdowns.length).toBeGreaterThan(0);
    const failures: string[] = [];
    for (const [id, f] of breakdowns) {
      try {
        const c = compileMetric(id, ctx);
        const field = columnOf(f.breakdown!)!;
        if (c.breakdown?.field !== field) failures.push(`${id}: compiled breakdown ${c.breakdown?.field}`);
        const read = isBucketed(f.breakdown!) ? analyzeFormula(parseFormula(f.breakdown.expression)).fieldRefs : [field];
        for (const x of read) if (!c.fields.includes(x)) failures.push(`${id}: ${x} not counted as read`);
        if (!c.sql.includes(`= _d.${field}`)) failures.push(`${id}: no aggregate grouped by ${field}`);
      } catch (e) {
        failures.push(`${id}: ${(e as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  });
});

// Every expression compiles in every dialect, and no dialect's output carries a Postgres-only token.
describe("SQL dialects over every formula", () => {
  it.each(DIALECTS.filter((d) => d !== "postgres"))("%s output has no Postgres-only token", (dialect) => {
    const ctx = { fields: Object.fromEntries(data.ontology!.fields!.map((f) => [f.id, f])), datasets: data.ontology!.datasets!, formulas: data.formulas!, dialect };
    const failures: string[] = [];
    let compiled = 0;
    for (const [id, f] of entries) {
      if (!f.formula) continue;
      for (const v of [undefined, ...Object.keys(f.forms ?? {}), ...Object.keys(f.variants ?? {}), ...Object.keys(f.breakdowns ?? {})]) {
        try {
          const sql = compileMetric(id, ctx, v).sql;
          compiled++;
          for (const token of DIALECT[dialect].forbidden) if (sql.includes(token)) failures.push(`${id}${v ? `:${v}` : ""}: ${token}`);
        } catch (e) {
          failures.push(`${id}${v ? `:${v}` : ""}: ${(e as Error).message}`);
        }
      }
    }
    expect(compiled).toBeGreaterThan(270);
    expect(failures).toEqual([]);
  });
});

/**
 * The GASP Ossie extension schema (standard/gasp-ossie-extension-v1.json):
 * it compiles, travels in the bundle under its served URL, and every GASP
 * nonportable_extensions payload each writer emits matches its placement's
 * definition: the reference export, the Acme adapter converted, the fixture
 * and Acme adapters compiled, the Acme DDL profiled, proposed and decided,
 * and that decided pair compiled. checkExport names the placement and the key
 * of a planted bad payload and leaves other vendors' payloads alone. A document
 * saved before the move to Ossie 0.3.0.dev0 (the `custom_extensions` key, each
 * payload a JSON string, version 0.2.0.dev0, or any one of the three) reads
 * the same as the current form through validate_mapping, compile_model and the
 * checks, and comes back from a tool in the current form.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { loadStandard } from "../src/loader.js";
import { adapterToOssie, resolveCompany, type Company } from "../src/ossie/adapt.js";
import { checkCompiledMetrics, checkExport } from "../src/ossie/check.js";
import { compileModel, type CompiledModel } from "../src/ossie/company.js";
import { recordDecisions, type Decision } from "../src/ossie/decide.js";
import { exportOssie, ossieYaml } from "../src/ossie/index.js";
import { exportOntology } from "../src/ossie/ontology.js";
import { parseStatistics, profileSchema } from "../src/ossie/profile.js";
import { proposeMapping } from "../src/ossie/propose.js";
import { GASP_VENDOR, LEGACY_EXTENSIONS_KEY, LEGACY_OSSIE_VERSION, OSSIE_DIALECT, OSSIE_VERSION, canonicalName, expressionText, extensionData, gaspExtension, migrateDocument, opaquePortableEntry, portableEntries, readGaspExtension, sameName, sourceProblems, sourceText, writeGaspExtension, type OssieExpression, type OssieExtension, type OssieMapping, type OssieSemanticModel } from "../src/ossie/types.js";
import { compileModelFromText, fieldSql } from "../src/ossie/company.js";
import { parseDocument } from "../src/ossie/adapt.js";
import { validateMapping } from "../src/ossie/adapt.js";
import { parse as parseYaml } from "yaml";
import { modelMetrics, scopedMetrics } from "../src/ossie/scope.js";
import type { Adapter } from "../src/tools.js";
import { acmeAdapterText, acmeDdl, parsedSchema } from "./ossie-helpers.js";
import { adapter as fixtureAdapter } from "./fixture-db.js";

const data = loadStandard();
const schemaPath = join(process.cwd(), "..", "standard", "gasp-ossie-extension-v1.json");
const fileSchema = JSON.parse(readFileSync(schemaPath, "utf-8")) as Record<string, unknown>;
const opts = { extensionSchema: data.extensionSchema };
const ontology = exportOntology(data);

const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(fileSchema);
const ID = "https://gaspwiki.com/schemas/gasp-ossie-extension-v1.json";
type Placement = "Model" | "Dataset" | "Metric" | "Mapping";
const validator = (p: Placement) => ajv.getSchema(`${ID}#/$defs/${p}Extension`)!;

/** Every GASP payload in a model and its mapping, validated by placement; one line per failure. */
function payloadErrors(model: OssieSemanticModel, mapping?: OssieMapping): { count: number; errors: string[] } {
  let count = 0;
  const errors: string[] = [];
  const check = (exts: OssieExtension[] | undefined, p: Placement, who: string) => {
    for (const e of exts ?? []) {
      if (e.vendor_name !== GASP_VENDOR) continue;
      count++;
      const v = validator(p);
      if (!v(e.data)) errors.push(`${who}: ${JSON.stringify(v.errors)}`);
    }
  };
  check(model.nonportable_extensions, "Model", "model");
  for (const d of model.datasets) {
    check(d.nonportable_extensions, "Dataset", `dataset ${d.name}`);
    for (const f of d.fields ?? []) expect(f.nonportable_extensions?.some((e) => e.vendor_name === GASP_VENDOR) ?? false).toBe(false);
  }
  for (const r of model.relationships ?? []) expect(r.nonportable_extensions?.some((e) => e.vendor_name === GASP_VENDOR) ?? false).toBe(false);
  for (const { metric: m } of scopedMetrics(model)) check(m.nonportable_extensions, "Metric", `metric ${m.name}`);
  if (mapping) check(mapping.nonportable_extensions, "Mapping", "mapping");
  return { count, errors };
}

const company = (adapterText: string, modelText?: string): Company => {
  const c = resolveCompany(adapterText, modelText, data);
  if ("error" in c) throw new Error(c.error);
  return c;
};
const compiled = (c: Company, o = {}): CompiledModel => {
  const r = compileModel(c, data, o);
  if ("error" in r) throw new Error(r.error);
  return r;
};
const extOf = (x: { nonportable_extensions?: OssieExtension[] }) => x.nonportable_extensions!.find((e) => e.vendor_name === GASP_VENDOR)!.data;

const acmeProposal = () => {
  const stats = parseStatistics(JSON.stringify([{ table: "billing.mrr_movements", column: "movement_type", rows: 1200, nulls: 0, distinct: 4, values: ["new", "upgrade", "cancel", "flex"] }]));
  if ("error" in stats) throw new Error(stats.error);
  const profiled = profileSchema(parsedSchema(acmeDdl), stats.stats, data, { organization: "Acme SaaS" });
  return { profiled, proposal: proposeMapping(profiled.model, data, { organization: "Acme SaaS" }) };
};
const recode = "CASE WHEN {{value}} = 'upgrade' THEN 'expansion' WHEN {{value}} = 'flex' THEN 'expansion' WHEN {{value}} = 'cancel' THEN 'churn' ELSE {{value}} END";
const decisions: Decision[] = [
  { about: "key", dataset: "analytics.usage_daily", answer: ["account_id", "workspace_id", "day"], owner: "Data platform", note: "one row per workspace per day" },
  { about: "type", dataset: "plan_prices", column: "price_tiers", answer: "String", owner: "Billing" },
  { about: "kind", dataset: "plan_prices", answer: "reference", owner: "Billing" },
  { about: "table", dataset: "plan_prices", to: "plan", owner: "Billing", note: "the price list is the plan catalogue" },
  { about: "table", dataset: "usage_daily", to: "lifecycle_event", accept: false, owner: "Product analytics" },
  { about: "field", dataset: "mrr_movements", column: "movement_type", to: "event_type", transform: recode, owner: "Finance", note: "flex is an expansion" },
  { about: "field", dataset: "subscriptions", column: "plan_code", to: "plan_id", accept: false, owner: "Billing", note: "plan_code is the SKU, not the plan" },
  { about: "owner", metric: "nrr", owner: "Finance", contact: "fpa@acme.example" },
  { about: "owner", metric: "All Core metrics", owner: "Finance" },
  { about: "topic", topic: "reporting currency", answer: "USD", owner: "Finance", note: "EUR invoices convert at the month-end rate" },
  { about: "topic", topic: "churn date", answer: "the subscription end date, not the cancellation request", owner: "Finance", date: "2026-10-30" },
];

describe("GASP Ossie extension schema", () => {
  it("compiles under Ajv 2020 and travels in the bundle under its served URL", () => {
    expect(() => new Ajv2020({ strict: false }).compile(fileSchema)).not.toThrow();
    expect(fileSchema.$id).toBe(ID);
    expect(data.extensionSchema).toEqual(fileSchema);
    for (const p of ["Model", "Dataset", "Metric", "Mapping"] as const) expect(validator(p)).toBeTypeOf("function");
  });

  it("describes every GASP payload of the reference export", () => {
    const exp = exportOssie(data); // throws on any checkExport problem, which now includes the schema
    expect(checkExport(exp, opts)).toEqual([]);
    const r = payloadErrors(exp.model, exp.mapping);
    expect(r.errors).toEqual([]);
    expect(r.count).toBeGreaterThan(exp.model.datasets.length);
    expect(exp.model.datasets.some((d) => extOf(d).staged === true)).toBe(true);
  });

  it("describes the Acme adapter converted to Ossie", () => {
    const form = adapterToOssie(JSON.parse(acmeAdapterText) as Adapter, data);
    expect(checkExport({ ontology, model: form.model, mapping: form.mapping }, opts)).toEqual([]);
    const r = payloadErrors(form.model, form.mapping);
    expect(r.errors).toEqual([]);
    expect(Object.keys(extOf(form.mapping))).toEqual(expect.arrayContaining(["organization", "metricOwners"]));
  });

  it("describes the fixture and Acme adapters compiled into their models", () => {
    const fixture = JSON.stringify(fixtureAdapter);
    for (const [text, o] of [[fixture, {}], [acmeAdapterText, { dialect: "snowflake" }]] as const) {
      const c = company(text);
      const r = compiled(c, o);
      expect(r.problems).toEqual([]);
      const form = adapterToOssie(c.adapter, data);
      expect(checkExport({ ontology, model: r.model, mapping: form.mapping }, opts)).toEqual([]);
      const p = payloadErrors(r.model, form.mapping);
      expect(p.errors).toEqual([]);
      expect(extOf(r.model).compiled).toBeDefined();
      expect(r.model.datasets.some((d) => d.nonportable_extensions && extOf(d).period_spine === true)).toBe(true);
    }
  });

  it("describes the Acme DDL profiled, proposed, decided and compiled", () => {
    const { profiled, proposal } = acmeProposal();
    const pm = payloadErrors(profiled.model);
    expect(pm.errors).toEqual([]);
    expect(extOf(profiled.model).profiled).toBeDefined();
    expect(proposal.problems).toEqual([]);
    expect(payloadErrors(proposal.model, proposal.mapping).errors).toEqual([]);
    expect(checkExport({ ontology, model: proposal.model, mapping: proposal.mapping }, opts)).toEqual([]);

    const decided = recordDecisions(proposal.model, proposal.mapping, decisions, data);
    expect(decided.problems).toEqual([]);
    expect(payloadErrors(decided.model, decided.mapping).errors).toEqual([]);
    const ext = extOf(decided.mapping);
    expect((ext.decisions as unknown[]).length).toBe(decisions.length);
    expect(ext.metricOwners).toBeDefined();

    const r = compiled(company(ossieYaml(decided.mapping), ossieYaml(decided.model)), { dialect: "snowflake" });
    expect(r.problems).toEqual([]);
    expect(payloadErrors(r.model, decided.mapping).errors).toEqual([]);
    expect(checkCompiledMetrics(r.model, new Set(modelMetrics(r.model).map((m) => m.name)), opts)).toEqual([]);
  });

  it("names the placement and the key of a bad payload and leaves other vendors alone", () => {
    const exp = exportOssie(data);
    const model: OssieSemanticModel = structuredClone(exp.model);
    const ds = model.datasets[0];
    ds.nonportable_extensions = [gaspExtension({ ...extOf(ds), colour: "blue" })];
    const m = model.metrics![0];
    m.nonportable_extensions = [gaspExtension({ ...extOf(m), gasp_version: 1 })];
    model.datasets[1].nonportable_extensions = [...(model.datasets[1].nonportable_extensions ?? []), { vendor_name: "Acme", data: { anything: [1, 2], goes: true } }];
    const mapping: OssieMapping = { ...exp.mapping, nonportable_extensions: [gaspExtension({ organization: 7 })] };

    const problems = checkExport({ ontology: exp.ontology, model, mapping }, opts);
    expect(problems).toContain(`Model: nonportable_extensions of dataset "${ds.name}" (GASP): \`/\` must NOT have additional properties: \`colour\``);
    expect(problems.some((p) => p.startsWith(`Model: nonportable_extensions of metric "${m.name}" (GASP): \`/gasp_version\``))).toBe(true);
    expect(problems).toContain("Mapping: nonportable_extensions of mapping (GASP): `/organization` must be string");
    expect(problems.filter((p) => p.includes(model.datasets[1].name))).toEqual([]);
    expect(problems).toHaveLength(3);
    // without the schema only the object check runs
    expect(checkExport({ ontology: exp.ontology, model, mapping })).toEqual([]);
    expect(checkCompiledMetrics(model, new Set([m.name]), opts)).toEqual([expect.stringContaining(`metric "${m.name}" (GASP): \`/gasp_version\``)]);
  });
});

describe("documents saved before the move to Ossie 0.3.0.dev0", () => {
  type Walk = (o: Record<string, unknown>) => void;
  /** A copy of the document with `each` applied to every object in it, outside the extension payloads. */
  const rewritten = <T>(doc: T, each: Walk): T => {
    const copy = structuredClone(doc);
    const walk = (v: unknown, inData = false): void => {
      if (Array.isArray(v)) { v.forEach((x) => walk(x, inData)); return; }
      if (typeof v !== "object" || v === null || inData) return;
      const o = v as Record<string, unknown>;
      for (const [k, x] of Object.entries(o)) walk(x, k === "data" && typeof o.vendor_name === "string");
      each(o);
    };
    walk(copy);
    return copy;
  };
  /** Every extension payload as the JSON string the earlier schema defined. */
  const stringForm = <T>(doc: T): T => rewritten(doc, (o) => {
    if (typeof o.vendor_name === "string" && typeof o.data === "object") o.data = JSON.stringify(o.data);
  });
  /** Every `nonportable_extensions` key under the name it had before apache/ossie #522. */
  const renamedForm = <T>(doc: T): T => rewritten(doc, (o) => {
    if (Array.isArray(o.nonportable_extensions)) { o[LEGACY_EXTENSIONS_KEY] = o.nonportable_extensions; delete o.nonportable_extensions; }
  });
  /** The document as 1.20 and 1.21 wrote it: the old key, string payloads and the old version. */
  const legacyForm = <T>(doc: T): T => ({ ...renamedForm(stringForm(doc)), version: LEGACY_OSSIE_VERSION });
  const countKeys = (doc: unknown, key: string): number => JSON.stringify(doc).split(`"${key}":`).length - 1;
  const countStrings = (doc: unknown): number => { let n = 0; rewritten(doc, (o) => { if (typeof o.vendor_name === "string" && typeof o.data === "string") n++; }); return n; };

  const form = adapterToOssie(JSON.parse(acmeAdapterText) as Adapter, data);
  const text = { mapping: ossieYaml(form.mapping), model: ossieYaml(form.model) };
  const legacy = { mapping: ossieYaml(legacyForm(form.mapping)), model: ossieYaml(legacyForm(form.model)) };
  const variants: Array<[string, { mapping: string; model: string }]> = [
    ["the old key, string payloads and the old version", legacy],
    ["string payloads alone", { mapping: ossieYaml(stringForm(form.mapping)), model: ossieYaml(stringForm(form.model)) }],
    ["the old key alone", { mapping: ossieYaml(renamedForm(form.mapping)), model: ossieYaml(renamedForm(form.model)) }],
    ["the old version alone", { mapping: ossieYaml({ ...form.mapping, version: LEGACY_OSSIE_VERSION }), model: ossieYaml({ ...form.model, version: LEGACY_OSSIE_VERSION }) }],
  ];

  it("GASP writes the current form: the new key, object payloads and version 0.3.0.dev0", () => {
    expect(OSSIE_VERSION).toBe("0.3.0.dev0");
    const exp = exportOssie(data);
    for (const d of [form.mapping, form.model, exp.ontology, exp.model, exp.mapping]) {
      const t = ossieYaml(d);
      expect(t).not.toContain(`${LEGACY_EXTENSIONS_KEY}:`);
      expect(t).toContain(`version: ${OSSIE_VERSION}`);
      expect(countStrings(d)).toBe(0);
    }
    expect(text.mapping).toContain("nonportable_extensions:"); // the synthesised Acme model carries none
    expect(countKeys(exp.model, "nonportable_extensions")).toBeGreaterThan(exp.model.datasets.length);
  });

  it("the legacy form is a different document", () => {
    expect(legacy.mapping).toContain(`${LEGACY_EXTENSIONS_KEY}:`);
    expect(legacy.mapping).not.toContain("nonportable_extensions:");
    expect(legacy.mapping).toContain(`version: ${LEGACY_OSSIE_VERSION}`);
    const model = exportOssie(data).model;
    expect(countStrings(legacyForm(model))).toBe(countKeys(model, "vendor_name"));
    expect(countKeys(legacyForm(model), LEGACY_EXTENSIONS_KEY)).toBe(countKeys(model, "nonportable_extensions"));
  });

  it("extensionData reads an object or a JSON string holding one and nothing else", () => {
    expect(extensionData({ data: '{"a": 1}' })).toEqual({ a: 1 });
    expect(extensionData({ data: { a: 1 } })).toEqual({ a: 1 });
    expect(extensionData({ data: "{not json" })).toBeUndefined();
    expect(extensionData({ data: "[1]" })).toBeUndefined();
    expect(extensionData({ data: [1] })).toBeUndefined();
    expect(extensionData({ data: 7 })).toBeUndefined();
    expect(extensionData(undefined)).toBeUndefined();
  });

  it("migrateDocument rewrites a legacy document to the current one in place and counts the rewrites", () => {
    const exp = exportOssie(data);
    for (const current of [form.mapping, form.model, exp.model, exp.mapping]) {
      const doc = legacyForm(current);
      const keys = countKeys(doc, LEGACY_EXTENSIONS_KEY);
      const strings = countStrings(doc);
      if (current === form.mapping || current === exp.model) { // the other two carry no extension, only the old version
        expect(keys).toBeGreaterThan(0);
        expect(strings).toBeGreaterThan(0);
      }
      expect(migrateDocument(doc)).toBe(1 + keys + strings);
      expect(doc).toEqual(current);
      expect(migrateDocument(doc)).toBe(0);
      const same = structuredClone(current);
      expect(migrateDocument(same)).toBe(0);
      expect(same).toEqual(current);
    }
  });

  it("migrateDocument keeps current entries first, leaves a vendor's own keys alone and a bad string for the check to name", () => {
    const both = { [LEGACY_EXTENSIONS_KEY]: [{ vendor_name: "ACME", data: "{}" }], nonportable_extensions: [{ vendor_name: GASP_VENDOR, data: { a: 1 } }] } as Record<string, unknown>;
    expect(migrateDocument(both)).toBe(2);
    expect(both).toEqual({ nonportable_extensions: [{ vendor_name: GASP_VENDOR, data: { a: 1 } }, { vendor_name: "ACME", data: {} }] });

    const inner = { version: "0.2.0.dev0", [LEGACY_EXTENSIONS_KEY]: [{ vendor_name: "ACME", data: { version: "0.2.0.dev0", [LEGACY_EXTENSIONS_KEY]: [{ vendor_name: "X", data: "{}" }] } }] };
    expect(migrateDocument(inner)).toBe(2);
    expect(inner).toEqual({ version: OSSIE_VERSION, nonportable_extensions: [{ vendor_name: "ACME", data: { version: "0.2.0.dev0", [LEGACY_EXTENSIONS_KEY]: [{ vendor_name: "X", data: "{}" }] } }] });

    const bad = { datasets: [{ name: "d", nonportable_extensions: [{ vendor_name: GASP_VENDOR, data: "{not json" }, { vendor_name: GASP_VENDOR, data: "[1]" }] }] };
    expect(migrateDocument(bad)).toBe(0);
    expect(bad.datasets[0].nonportable_extensions.map((e) => e.data)).toEqual(["{not json", "[1]"]);

    const other = { version: "1.0.0", name: "x" };
    expect(migrateDocument(other)).toBe(0);
    expect(other.version).toBe("1.0.0");
  });

  for (const [name, t] of variants) {
    it(`validate_mapping and compile_model read ${name} as the current form`, () => {
      const report = validateMapping(text.mapping, text.model, data);
      expect(report).toContain("Valid against apache/ossie ontology/mapping.json.");
      expect(validateMapping(t.mapping, t.model, data)).toEqual(report);
      const document = compileModelFromText(text.mapping, text.model, data, { document: true });
      expect(document).toContain("gasp_");
      expect(compileModelFromText(t.mapping, t.model, data, { document: true })).toEqual(document);
      const c = company(t.mapping, t.model);
      expect(compiled(c).model).toEqual(compiled(company(text.mapping, text.model)).model);
    });
  }

  it("a model whose key names its date twice, as adapterToOssie wrote it until 2026-11-19, loads with the field once", () => {
    const current = adapterToOssie(fixtureAdapter as Adapter, data);
    const old = structuredClone(current.model);
    const twice = old.datasets.filter((d) => ["financials", "forecast", "balance_sheet"].includes(d.name));
    expect(twice).toHaveLength(3);
    for (const d of twice) d.primary_key = [d.primary_key![0], d.primary_key![0]];
    const mapping = ossieYaml(current.mapping);
    expect(compiled(company(mapping, ossieYaml(old))).problems).toEqual([]);
    expect(validateMapping(mapping, ossieYaml(old), data)).toEqual(validateMapping(mapping, ossieYaml(current.model), data));
    expect(migrateDocument(old)).toBe(3);
    expect(old).toEqual(current.model);
  });

  it("a tool that loads a legacy document hands back a current one", () => {
    const c = company(legacy.mapping, legacy.model);
    expect(c.model.version).toBe(OSSIE_VERSION);
    expect(countKeys(c.model, LEGACY_EXTENSIONS_KEY)).toBe(0);
    expect(countStrings(c.model)).toBe(0);
    const document = compileModelFromText(legacy.mapping, legacy.model, data, { document: true });
    expect(document).toContain(`version: ${OSSIE_VERSION}`);
    expect(document).toContain("nonportable_extensions:");
    expect(document).not.toContain(LEGACY_EXTENSIONS_KEY);
    expect(document).not.toContain(LEGACY_OSSIE_VERSION);
  });

  it("the checks read string payloads in memory and name a payload that is not an object", () => {
    const exp = exportOssie(data);
    const docs = { ontology: exp.ontology, model: stringForm(exp.model), mapping: stringForm(exp.mapping) };
    expect(countStrings(docs.model)).toBeGreaterThan(exp.model.datasets.length);
    expect(checkExport(docs, opts)).toEqual([]);
    const ds = docs.model.datasets[0];
    const entry = ds.nonportable_extensions![0] as { data: unknown };
    entry.data = JSON.stringify({ ...extensionData(entry), colour: "blue" });
    expect(checkExport(docs, opts)).toEqual([`Model: nonportable_extensions of dataset "${ds.name}" (GASP): \`/\` must NOT have additional properties: \`colour\``]);
    entry.data = 7;
    expect(checkExport(docs, opts)).toEqual([`Model: nonportable_extensions data of dataset "${ds.name}" (vendor GASP) is not an object`]);
    entry.data = "{not json";
    expect(checkExport(docs, opts)).toEqual([`Model: nonportable_extensions data of dataset "${ds.name}" (vendor GASP) is not an object`]);
  });
});

// Two forms upstream has proposed and not yet merged: vendor and dialect names
// in any case (apache/ossie #712) and a table source as an object (#704). The
// pinned validator accepts neither, so GASP reads them and writes neither.
describe("documents in the forms upstream has proposed", () => {
  /** A copy with `each` applied to every object outside the extension payloads. */
  const rewritten = <T>(doc: T, each: (o: Record<string, unknown>) => void): T => {
    const copy = structuredClone(doc);
    const walk = (v: unknown, inData = false): void => {
      if (Array.isArray(v)) { v.forEach((x) => walk(x, inData)); return; }
      if (typeof v !== "object" || v === null || inData) return;
      const o = v as Record<string, unknown>;
      for (const [k, x] of Object.entries(o)) walk(x, k === "data" && typeof o.vendor_name === "string");
      each(o);
    };
    walk(copy);
    return copy;
  };
  const vendorsAs = <T>(doc: T, spell: (s: string) => string): T => rewritten(doc, (o) => { if (typeof o.vendor_name === "string") o.vendor_name = spell(o.vendor_name); });
  /** Every `sql` expression as a dialect entry under `name`, the form documents carried before `sql` existed. */
  const dialectsAs = <T>(doc: T, name: string): T => rewritten(doc, (o) => {
    const e = o.expression as { sql?: string; dialects?: unknown } | undefined;
    if (typeof e?.sql === "string") o.expression = { dialects: [{ dialect: name, expression: e.sql }] };
  });
  /** Every dataset source that is a dotted table name as a table object, alternate parts labelled with a level. */
  const sourcesAsObjects = <T>(doc: T): T => rewritten(doc, (o) => {
    if (!Array.isArray(o.datasets)) return;
    for (const d of o.datasets as Array<{ source: unknown }>) {
      if (typeof d.source !== "string" || !/^[\w$.]+$/.test(d.source)) continue;
      d.source = { kind: "table", identifier: d.source.split(".").map((name, i) => (i % 2 ? name : { name, level: i ? "table" : "schema" })) };
    }
  });
  const lower = (s: string) => s.toLowerCase();
  const mixed = (s: string) => s[0] + s.slice(1).toLowerCase();

  const form = adapterToOssie(JSON.parse(acmeAdapterText) as Adapter, data);
  const mapping = ossieYaml(form.mapping);
  // The compiled Acme model: GASP extensions on the model, the staged datasets and every compiled metric.
  const compiledModel = parseYaml(compileModelFromText(mapping, ossieYaml(form.model), data, { document: true }).split("```yaml\n")[1].split("\n```")[0]) as OssieSemanticModel;
  const model = ossieYaml(compiledModel);
  const report = validateMapping(mapping, model, data);
  const document = compileModelFromText(mapping, model, data, { document: true });

  it("the baseline is a compiled model that recompiles to itself", () => {
    expect(report).toContain("Valid against apache/ossie ontology/mapping.json.");
    expect(model).toContain("vendor_name: GASP");
    expect(compiledModel.datasets.some((d) => d.name === "gasp_account_cohorts")).toBe(true);
    expect(document).toContain(model.trim());
  });

  it("names compare by ASCII case alone", () => {
    expect(canonicalName("gasp")).toBe("GASP");
    expect(canonicalName("ossie_sql_2026")).toBe(OSSIE_DIALECT);
    expect(canonicalName("Größe ab")).toBe("GRößE AB");
    expect(sameName("Gasp", GASP_VENDOR)).toBe(true);
    expect(sameName("GASP ", GASP_VENDOR)).toBe(false);
    expect(sameName(undefined, GASP_VENDOR)).toBe(false);
  });

  for (const [name, spell] of [["lowercase", lower], ["mixed case", mixed]] as const) {
    it(`validate_mapping and compile_model read vendor names in ${name} as the current form`, () => {
      const t = { mapping: ossieYaml(vendorsAs(form.mapping, spell)), model: ossieYaml(vendorsAs(compiledModel, spell)) };
      expect(t.model).toContain(`vendor_name: ${spell(GASP_VENDOR)}`);
      expect(t.model).not.toContain(`vendor_name: ${GASP_VENDOR}`);
      expect(t.mapping).not.toContain(`vendor_name: ${GASP_VENDOR}`);
      expect(validateMapping(t.mapping, t.model, data)).toEqual(report);
      expect(compileModelFromText(t.mapping, t.model, data, { document: true })).toEqual(document);
      expect(company(t.mapping, t.model).model).toEqual(company(mapping, model).model);
    });

    it(`validate_mapping and compile_model read dialect names in ${name} as the current form`, () => {
      const current = { mapping, model: ossieYaml(dialectsAs(compiledModel, OSSIE_DIALECT)) };
      const t = { mapping, model: ossieYaml(dialectsAs(compiledModel, spell(OSSIE_DIALECT))) };
      expect(t.model).toContain(`dialect: ${spell(OSSIE_DIALECT)}`);
      expect(t.model).not.toContain(`dialect: ${OSSIE_DIALECT}`);
      const expected = validateMapping(current.mapping, current.model, data);
      expect(expected).toContain("Valid against apache/ossie ontology/mapping.json.");
      expect(validateMapping(t.mapping, t.model, data)).toEqual(expected);
      expect(compileModelFromText(t.mapping, t.model, data, { document: true })).toEqual(compileModelFromText(current.mapping, current.model, data, { document: true }));
    });
  }

  it("the readers take either case in memory, and a field's warehouse entry is found under any spelling", () => {
    const exts = [{ vendor_name: "ACME", data: { a: 1 } }, { vendor_name: "gasp", data: { b: 2 } }];
    expect(readGaspExtension(exts)).toEqual({ b: 2 });
    expect(writeGaspExtension(exts, { c: 3 })).toEqual([{ vendor_name: GASP_VENDOR, data: { c: 3 } }, { vendor_name: "ACME", data: { a: 1 } }]);
    // The older form: the portable text as a `dialects` entry. Migration moves it into `sql` (apache/ossie #817 and #868).
    const field = { name: "amount", expression: { dialects: [{ dialect: "Snowflake", expression: "amount_cents / 100" }, { dialect: "ossie_sql_2026", expression: "amount" }] } as OssieExpression };
    expect(migrateDocument(field)).toBe(2); // the key, and Snowflake respelled as GASP reads it
    const e = field.expression;
    expect(e).toEqual({ sql: "amount", nonportable_dialects: [{ dialect: "SNOWFLAKE", expression: "amount_cents / 100" }] });
    expect(expressionText({ expression: e })).toBe("amount");
    expect(portableEntries(e)).toEqual([{ dialect: OSSIE_DIALECT, expression: "amount" }, { dialect: "SNOWFLAKE", expression: "amount_cents / 100" }]);
    // In the current key an OSSIE_SQL_2026 entry is opaque: it is no portable form, beside `sql` or alone.
    const opaque = { nonportable_dialects: [{ dialect: "Ossie_Sql_2026", expression: "y" }] };
    expect(portableEntries({ sql: "x", ...opaque })).toEqual([{ dialect: OSSIE_DIALECT, expression: "x" }]);
    expect(portableEntries(opaque)).toEqual([]);
    expect(opaquePortableEntry(opaque)).toBe(true);
    expect(opaquePortableEntry(e)).toBe(false);
    expect(fieldSql({ name: "amount", expression: e }, "snowflake")).toBe("amount_cents / 100");
    expect(fieldSql({ name: "amount", expression: e }, "bigquery")).toBe("amount");

    const exp = exportOssie(data);
    const docs = { ontology: exp.ontology, model: vendorsAs(exp.model, lower), mapping: vendorsAs(exp.mapping, lower) };
    expect(checkExport(docs, opts)).toEqual([]);
    const ds = docs.model.datasets.find((d) => d.nonportable_extensions?.length)!;
    (ds.nonportable_extensions![0].data as Record<string, unknown>).colour = "blue";
    expect(checkExport(docs, opts)).toEqual([`Model: nonportable_extensions of dataset "${ds.name}" (GASP): \`/\` must NOT have additional properties: \`colour\``]);
  });

  it("migrateDocument respells GASP's vendor name and the dialects it reads, and leaves every other name as written", () => {
    const doc = {
      nonportable_extensions: [{ vendor_name: "gasp", data: { vendor_name: "gasp" } }, { vendor_name: "acme", data: {} }],
      datasets: [{ name: "d", source: "s.d", fields: [{ name: "f", expression: { dialects: [
        { dialect: "ossie_sql_2026", expression: "f" }, { dialect: "snowflake", expression: "f" }, { dialect: "Postgres", expression: "f" },
        { dialect: "my_dialect", expression: "f" }, { dialect: "BIGQUERY", expression: "f" },
      ] } }] }],
    };
    expect(migrateDocument(doc)).toBe(4);
    expect(doc.nonportable_extensions).toEqual([{ vendor_name: GASP_VENDOR, data: { vendor_name: "gasp" } }, { vendor_name: "acme", data: {} }]);
    const migrated = doc.datasets[0].fields[0].expression as OssieExpression;
    expect(migrated.sql).toBe("f");
    expect(migrated.nonportable_dialects!.map((d) => d.dialect)).toEqual(["SNOWFLAKE", "POSTGRES", "my_dialect", "BIGQUERY"]);
    expect("dialects" in migrated).toBe(false);
    expect(migrateDocument(doc)).toBe(0);
  });

  it("migrateDocument reads an ontology written before apache/ossie #850 as the current one", () => {
    const current = exportOssie(data).ontology;
    const { concepts, ...head } = current;
    const older = JSON.parse(JSON.stringify({ ...head, ontology: concepts.map(({ name, ...c }) => ({ concept: name, ...c })) }));
    expect(migrateDocument(older)).toBe(1);
    expect(older).toEqual(JSON.parse(JSON.stringify(current)));
    // A role still names its player with `concept`, in both forms.
    expect(JSON.stringify(older)).toContain('"roles":[{"concept":');
    expect(migrateDocument(older)).toBe(0);
  });

  it("validate_mapping and compile_model read a table source written as an object as the string form", () => {
    const objects = sourcesAsObjects(compiledModel);
    const tables = compiledModel.datasets.filter((d) => /^[\w$.]+$/.test(d.source));
    expect(tables.length).toBeGreaterThanOrEqual(4);
    expect(objects.datasets.find((d) => d.name === tables[0].name)!.source).toEqual({ kind: "table", identifier: [{ name: "billing", level: "schema" }, tables[0].source.split(".")[1]] });
    const t = { mapping, model: ossieYaml(objects) };
    expect(t.model).toContain("kind: table");
    expect(validateMapping(t.mapping, t.model, data)).toEqual(report);
    expect(compileModelFromText(t.mapping, t.model, data, { document: true })).toEqual(document);
    expect(company(t.mapping, t.model).model).toEqual(company(mapping, model).model);
    const copy = structuredClone(objects);
    expect(migrateDocument(copy)).toBe(tables.length);
    expect(copy).toEqual(compiledModel);
  });

  it("sourceText gives a table object's parts joined by a dot and names what it cannot read", () => {
    expect(sourceText("billing.subscriptions")).toEqual({ text: "billing.subscriptions" });
    expect(sourceText("SELECT 1")).toEqual({ text: "SELECT 1" });
    expect(sourceText({ kind: "table", identifier: ["orders"] })).toEqual({ text: "orders" });
    expect(sourceText({ kind: "table", identifier: [{ name: "PROD", level: "catalog" }, "sales", { name: "orders$1", level: "table" }] })).toEqual({ text: "PROD.sales.orders$1" });
    const problem = (s: unknown) => (sourceText(s) as { problem: string }).problem;
    expect(problem({ kind: "query", sql: "SELECT 1" })).toContain('source kind "query" is not supported');
    expect(problem({ identifier: ["orders"] })).toContain("source kind undefined is not supported");
    expect(problem({ kind: "table" })).toBe("table source has no identifier parts");
    expect(problem({ kind: "table", identifier: [] })).toBe("table source has no identifier parts");
    expect(problem({ kind: "table", identifier: ["sales", { level: "table" }] })).toContain("identifier part with no name");
    expect(problem({ kind: "table", identifier: ["prod", "sales", "eu.orders"] })).toContain('part "eu.orders" is not a plain identifier');
    expect(problem({ kind: "table", identifier: ["my project", "orders"] })).toContain('part "my project" is not a plain identifier');
    expect(problem({ kind: "table", identifier: ["2024"] })).toContain('part "2024" is not a plain identifier');
    expect(problem(7)).toBe("source is neither a string nor an object");
    expect(problem(["a"])).toBe("source is neither a string nor an object");
  });

  it("a source no reader can take is refused by name, never flattened or read as another kind", () => {
    const withSource = (source: unknown) => {
      const m = structuredClone(compiledModel) as unknown as { datasets: Array<{ name: string; source: unknown }> };
      m.datasets[0].source = source;
      return { name: m.datasets[0].name, text: JSON.stringify(m), doc: m };
    };
    const dotted = withSource({ kind: "table", identifier: ["prod", "sales", "eu.orders"] });
    expect(migrateDocument(structuredClone(dotted.doc))).toBe(0);
    expect(sourceProblems(dotted.doc)).toEqual([`Dataset "${dotted.name}": table source part "eu.orders" is not a plain identifier (letters, digits, _ and $). GASP writes table names unquoted and cannot name this table; a source of plain parts, such as a view over it, loads.`]);
    expect(parseDocument(dotted.text)).toEqual({ error: sourceProblems(dotted.doc)[0] });
    expect(validateMapping(mapping, dotted.text, data)).toBe(`Invalid semantic model. ${sourceProblems(dotted.doc)[0]}`);
    expect(compileModelFromText(mapping, dotted.text, data, { document: true })).toContain(`Dataset "${dotted.name}": table source part "eu.orders"`);

    const query = withSource({ kind: "query", sql: "SELECT * FROM billing.subscriptions" });
    expect(parseDocument(query.text).error).toBe(`Dataset "${query.name}": source kind "query" is not supported; GASP reads a string or a table source, { kind: table, identifier: [...] }.`);
    expect(validateMapping(mapping, query.text, data)).toContain("Invalid semantic model.");

    expect(sourceProblems(compiledModel)).toEqual([]);
    expect(sourceProblems({ nonportable_extensions: [{ vendor_name: "ACME", data: { datasets: [{ name: "x", source: { kind: "file" } }] } }] })).toEqual([]);
  });

  it("a tool that loads either form hands back the form the pinned validator accepts", () => {
    const t = { mapping: ossieYaml(vendorsAs(form.mapping, lower)), model: ossieYaml(sourcesAsObjects(vendorsAs(dialectsAs(compiledModel, lower(OSSIE_DIALECT)), lower))) };
    const c = company(t.mapping, t.model);
    expect(c.model.datasets.every((d) => typeof d.source === "string")).toBe(true);
    const out = compileModelFromText(t.mapping, t.model, data, { document: true });
    expect(out).not.toContain("kind: table");
    expect(out).not.toContain("vendor_name: gasp");
    expect(out).not.toContain("dialect: ossie_sql_2026");
    expect(out).toContain("vendor_name: GASP");
    expect(GASP_VENDOR).toBe(canonicalName(GASP_VENDOR));
    expect(ossieYaml(exportOssie(data).model)).not.toContain("kind: table");
  });
});

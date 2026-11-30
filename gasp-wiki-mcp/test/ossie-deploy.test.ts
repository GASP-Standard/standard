import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { APPLY_PY, runPython } from "../src/ossie/ost.js";
import { uvAvailable } from "../src/ossie/validate.js";

// apply.py, the reference reading of the deployment draft behind the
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
  sources: [{ dataset: "orders", source: { kind: "table", identifier: ["dev", "orders"] }, columns: { GROSS: "GROSS_AMT" }, ...binding }],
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

// The model's derived dataset reads sales.orders by name, so every deployment of it is rejected for that alone.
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
    // A quoted identifier is its own exact name, whatever the naming policy.
    expect(field(r.applied!, "mixed")).toBe("\"MixedCase\"");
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

  it("rejects a binding for a derived dataset and the derived query's own table reads", async () => {
    const doc = deployment();
    doc.sources.push({ dataset: "big_orders", source: { kind: "table", identifier: ["dev", "big"] }, columns: {} as never });
    const r = await apply(doc);
    expect(r.code).toBe(1);
    expect(r.lines).toContain("reject stage 2 [big_orders] binding for big_orders, a derived dataset: its source is a query in the model, and a deployment binds base datasets only");
    expect(r.lines.some((l) => l.startsWith("reject stage 2 [big_orders, sales.orders] derived dataset big_orders reads sales.orders, the model's own source for orders"))).toBe(true);
  });

  it("rejects a naming policy it does not know and a document that is no deployment", async () => {
    expect((await apply(deployment({ naming: "exact" }), [], BASE_ONLY)).lines).toContain("reject stage 1 [naming] naming is 'exact'; this reading knows upper and lower");
    expect((await apply({ name: "x", datasets: [] }, [], BASE_ONLY)).lines).toEqual(["reject", "reject stage 1 not a deployment document: it needs semantic_model_ref and sources"]);
  });

  it("upper is the default naming policy, the draft's rule 4", async () => {
    const doc = deployment();
    delete (doc as Record<string, unknown>).naming;
    const r = await apply(doc, ["--catalog", "catalog.json"], BASE_ONLY);
    expect(r.lines).toContain("reject stage 3 [orders, DISCOUNT] column DISCOUNT of orders resolves to DISCOUNT under naming upper, which dev.orders does not hold; it needs a columns entry");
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

import { describe, it, expect, beforeAll } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadStandard, findDefinition, search } from "../src/loader.js";
import { SITE, metricUrl, definitionUrl, nodeUrl, resolveDocLink, celClassUrl, datasetUrl, calculatorUrl, rulingUrl, slashed } from "../src/urls.js";
import { RULINGS } from "../src/rulings/index.js";
import { PRESETS, questionToQuery } from "../src/recurring.js";
import type { StandardData } from "../src/types.js";

// Regression: agents were handed definitions with no URL and guessed their
// own (/v1/definitions/signal_type, /v1/taxonomy/signal-type, ...), which 404.
// Every URL the MCP emits must be a real gaspwiki.com page.

const __dirname = dirname(fileURLToPath(import.meta.url));
const FRONTEND = join(__dirname, "..", "..", "gasp-wiki-frontend");
const PAGES = join(FRONTEND, "src", "pages");
const STANDARD_METRICS = join(__dirname, "..", "..", "standard", "metrics");
const DIST = join(FRONTEND, "dist");

let data: StandardData;

beforeAll(() => {
  data = loadStandard();
});

/** Every URL the tools can emit, with where it came from */
function emittedUrls(d: StandardData): Array<{ from: string; url: string }> {
  const out: Array<{ from: string; url: string }> = [];
  for (const m of d.metrics) out.push({ from: `metric ${m.name}`, url: metricUrl(m) });
  for (const def of d.definitions) {
    out.push({ from: `definition ${def.term}`, url: definitionUrl(def) });
    for (const link of [def.canonicalLink, def.referenceLink]) {
      const url = link ? resolveDocLink(link) : null;
      if (url) out.push({ from: `link on ${def.term}`, url });
    }
  }
  for (const n of d.nodes) out.push({ from: `node ${n.id}`, url: nodeUrl(n) });
  // classify_revenue links the calculator, opened on the question it was asked.
  out.push({ from: "calculator", url: calculatorUrl() });
  for (const p of PRESETS) out.push({ from: `calculator, ${p.label}`, url: calculatorUrl(questionToQuery(p.question)) });
  // lookup_metric, lookup_definition and classify_revenue link the rulings.
  for (const r of RULINGS) out.push({ from: `ruling ${r.slug}`, url: rulingUrl(r.slug) });
  return out;
}

/** A page's path as the route sets below hold it: without its closing slash */
const routeOf = (url: string): string => new URL(url).pathname.replace(/(.)\/$/, "$1");

/** Static page routes from src/pages (files without [params]) */
function staticRoutes(): Set<string> {
  const routes = new Set<string>();
  const walk = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), `${prefix}/${entry.name}`);
      else if (entry.name.endsWith(".astro") && !entry.name.includes("[")) {
        const name = entry.name.replace(/\.astro$/, "");
        routes.add(name === "index" ? prefix || "/" : `${prefix}/${name}`);
      }
    }
  };
  walk(PAGES, "");
  return routes;
}

describe("graph node URLs", () => {
  it("every metric node links to its canonical metric page and every entity or concept to a glossary page", () => {
    const metricPaths = new Set(data.metrics.map((m) => routeOf(metricUrl(m))));
    for (const n of data.nodes) {
      const path = routeOf(nodeUrl(n));
      if (!n.nodeType || n.nodeType === "metric") expect(metricPaths.has(path), n.id).toBe(true);
      else expect(path.startsWith("/v1/definitions"), n.id).toBe(true);
    }
    const withDefinition = data.nodes.filter((n) => n.nodeType && n.definition);
    expect(withDefinition.length).toBeGreaterThan(0);
    for (const n of withDefinition) expect(nodeUrl(n)).toBe(`${SITE}/v1/definitions/${n.definition}/`);
  });
});

describe("URL helpers", () => {
  it("gives the four framework terms their definition pages", () => {
    for (const slug of ["signal-type", "sensitivity-tier", "access-scope", "metric-owner"]) {
      const def = data.definitions.find((d) => d.slug === slug);
      expect(def, slug).toBeDefined();
      expect(definitionUrl(def!)).toBe(`${SITE}/v1/definitions/${slug}/`);
    }
  });

  it("parses **Reference:** links on framework terms", () => {
    const bySlug = (s: string) => data.definitions.find((d) => d.slug === s)!;
    // The standard may write a site path with or without its slash; the URL the tools print carries it.
    const link = (s: string) => resolveDocLink(bySlug(s).referenceLink!);
    expect(link("signal-type")).toBe(`${SITE}/v1/taxonomy/`);
    expect(link("sensitivity-tier")).toBe(`${SITE}/v1/governance/#sensitivity-tier`);
    expect(link("access-scope")).toBe(`${SITE}/v1/governance/#access-scope`);
    expect(link("metric-owner")).toBe(`${SITE}/v1/adapter/#metric-owners`);
  });

  it("builds metric URLs from department and slug", () => {
    const nrr = data.metrics.find((m) => m.department === "Customer Success" && m.name.includes("NRR"));
    expect(nrr).toBeDefined();
    expect(metricUrl(nrr!)).toBe(`${SITE}/v1/metrics/customer-success/${nrr!.slug}/`);
  });

  it("resolves standard file links the way the website does", () => {
    expect(resolveDocLink("metrics/core.md#mrr")).toBe(`${SITE}/v1/metrics/core/mrr/`);
    expect(resolveDocLink("cel.md#change-nature")).toBe(`${SITE}/v1/cel/#change-nature`);
    expect(resolveDocLink("/v1/adapter#metric-owners")).toBe(`${SITE}/v1/adapter/#metric-owners`);
    expect(resolveDocLink("/v1/adapter/#metric-owners")).toBe(`${SITE}/v1/adapter/#metric-owners`);
    expect(resolveDocLink("/downloads/gasp-adapter-template.json")).toBe(`${SITE}/downloads/gasp-adapter-template.json`);
    expect(resolveDocLink("/api/standard.json")).toBe(`${SITE}/api/standard.json`);
    expect(resolveDocLink("ontology.json in the GASP repository")).toBeNull();
  });

  // The site answers a page address without its closing slash with a redirect,
  // so every page address the tools print carries the slash, before any query or fragment.
  it("ends every emitted page address in a slash", () => {
    const bare = emittedUrls(data).filter(({ url }) => !new URL(url).pathname.endsWith("/"));
    expect(bare).toEqual([]);
    expect(calculatorUrl("kind=subscription")).toBe(`${SITE}/research/does-it-count/?kind=subscription`);
    expect(slashed(`${SITE}/v1/tools`)).toBe(`${SITE}/v1/tools/`);
    expect(slashed(`${SITE}/v1/tools?ref=x#hosted`)).toBe(`${SITE}/v1/tools/?ref=x#hosted`);
    expect(slashed(`${SITE}/llms.txt`)).toBe(`${SITE}/llms.txt`);
    expect(slashed(SITE)).toBe(SITE);
  });
});

describe("findDefinition", () => {
  it("finds framework terms by name, case-insensitively", () => {
    expect(findDefinition(data, "signal type")?.slug).toBe("signal-type");
    expect(findDefinition(data, "Metric Owner")?.slug).toBe("metric-owner");
  });

  it("finds by slug and by abbreviation in parentheses", () => {
    expect(findDefinition(data, "sensitivity-tier")?.slug).toBe("sensitivity-tier");
    expect(findDefinition(data, "CEL")?.term).toContain("Commercial Event Ledger");
  });

  it("returns undefined for unknown terms", () => {
    expect(findDefinition(data, "xyzzy nonexistent")).toBeUndefined();
  });
});

describe("search results carry URLs", () => {
  it("links definition hits to their definition page", () => {
    const hit = search(data, "signal type", 5).find((r) => r.type === "definition");
    expect(hit?.url).toBe(`${SITE}/v1/definitions/signal-type/`);
  });

  it("links metric hits to their metric page", () => {
    const hit = search(data, "NRR", 5).find((r) => r.type === "metric");
    expect(hit?.url).toMatch(new RegExp(`^${SITE}/v1/metrics/[a-z-]+/[a-z0-9-]+/$`));
  });
});

// The route checks need the website source. A mirror holding only standard/
// and gasp-wiki-mcp/ skips them; the monorepo always runs them.
if (!existsSync(PAGES)) console.log(`urls.test: ${FRONTEND} not found, skipping route checks against the website`);

describe.skipIf(!existsSync(PAGES))("every emitted URL resolves", () => {
  it("points at a real route (source pages + standard data)", () => {
    const statics = staticRoutes();
    const metricPaths = new Set(data.metrics.map((m) => routeOf(metricUrl(m))));
    const defPaths = new Set(data.definitions.map((d) => `/v1/definitions/${d.slug}`));
    // metrics/[...slug].astro: one department page per standard/metrics/*.md
    for (const f of readdirSync(STANDARD_METRICS)) {
      if (f.endsWith(".md")) statics.add(`/v1/metrics/${f.replace(/\.md$/, "")}`);
    }
    // rulings/[slug].astro: one page per ruling in the list
    const rulingPaths = new Set(existsSync(join(PAGES, "v1", "rulings", "[slug].astro")) ? RULINGS.map((r) => routeOf(rulingUrl(r.slug))) : []);
    const bad = emittedUrls(data).filter(({ url }) => {
      expect(url.startsWith(`${SITE}/`)).toBe(true);
      const path = routeOf(url);
      return !(statics.has(path) || metricPaths.has(path) || defPaths.has(path) || rulingPaths.has(path));
    });
    expect(bad).toEqual([]);
  });

  it("a CEL class address is the CEL page with the class heading's anchor", () => {
    expect(celClassUrl("Revenue_Event")).toBe(`${SITE}/v1/cel/#revenue_event`);
    expect(staticRoutes().has("/v1/cel")).toBe(true);
  });

  it.skipIf(!existsSync(join(DIST, "v1", "cel", "index.html")))("every CEL class anchor exists on the built CEL page", () => {
    const html = readFileSync(join(DIST, "v1", "cel", "index.html"), "utf-8");
    const classes = new Set(Object.values(data.ontology!.datasets ?? {}).flatMap((d) => (d.cel ? [d.cel] : [])));
    expect(classes.size).toBe(6);
    for (const c of classes) expect(html, c).toContain(`id="${new URL(celClassUrl(c)).hash.slice(1)}"`);
  });

  it("a dataset address is the datasets reference with the dataset id as anchor", () => {
    expect(datasetUrl("usage_record")).toBe(`${SITE}/v1/datasets/#usage_record`);
    expect(staticRoutes().has("/v1/datasets")).toBe(true);
  });

  it.skipIf(!existsSync(join(DIST, "v1", "datasets", "index.html")))("every dataset has its anchor on the built datasets reference", () => {
    const html = readFileSync(join(DIST, "v1", "datasets", "index.html"), "utf-8");
    const ids = Object.keys(data.ontology!.datasets ?? {});
    expect(ids.length).toBeGreaterThan(50);
    for (const id of ids) expect(html, id).toContain(`id="${new URL(datasetUrl(id)).hash.slice(1)}"`);
  });

  it.skipIf(!existsSync(DIST))("exists in the built site", () => {
    const missing = emittedUrls(data).filter(({ url }) => {
      const path = routeOf(url);
      return !existsSync(join(DIST, path, "index.html")) && !existsSync(join(DIST, `${path}.html`));
    });
    expect(missing).toEqual([]);
  });
});

/**
 * Canonical gaspwiki.com URLs for standard content.
 *
 * Mirrors the website's routing (gasp-wiki-frontend/src/pages and
 * utils/metric-helpers.ts) so agents get working links instead of guessing.
 * test/urls.test.ts checks every emitted URL against the site's routes.
 */
import type { Metric, Definition, RelationshipNode } from "./types.js";

export const SITE = "https://gaspwiki.com";

/** The public repository of the standard and the MCP package (the mirror). */
export const REPOSITORY = "https://github.com/GASP-Standard/standard";

/**
 * A page address ends in a slash, placed before any query or fragment: the site
 * answers the slashless form with a redirect. A file (a last segment with an
 * extension) and anything under /api keep their address as written.
 */
export function slashed(address: string): string {
  const [, path, rest] = /^([^?#]*)(.*)$/s.exec(address)!;
  const last = path.slice(path.lastIndexOf("/") + 1);
  if (path.endsWith("/") || /\.[a-z0-9]+$/i.test(last) || /(^|\/)api\//.test(path) || /^https?:\/\/[^/]+$/.test(path)) return address;
  return `${path}/${rest}`;
}

function deptSlug(dept: string): string {
  return dept.toLowerCase().replace(/\s+/g, "-");
}

/** Every metric record has its own page, including cross-reference stubs */
export function metricUrl(m: Pick<Metric, "department" | "slug">): string {
  return `${SITE}/v1/metrics/${deptSlug(m.department)}/${m.slug}/`;
}

export function definitionUrl(d: Pick<Definition, "slug">): string {
  return `${SITE}/v1/definitions/${d.slug}/`;
}

/** A CEL event class (`Revenue_Event`) is a heading of the CEL page, so its address is that heading's anchor. */
export function celClassUrl(celClass: string): string {
  return `${SITE}/v1/cel/#${celClass.toLowerCase()}`;
}

/** A dataset (`subscription`, `usage_record`) is an entry of the datasets reference, so its address is that entry's anchor. */
export function datasetUrl(datasetId: string): string {
  return `${SITE}/v1/datasets/#${datasetId}`;
}

/**
 * The page behind a relationship graph node, the same rule the site uses to
 * generate src/data/metric-links.ts: a metric node links to its canonical
 * metric page, an entity or concept node to its glossary page when it has one
 * and to the glossary index otherwise.
 */
export function nodeUrl(n: Pick<RelationshipNode, "nodeType" | "department" | "slug" | "definition">): string {
  if ((!n.nodeType || n.nodeType === "metric") && n.department && n.slug) return metricUrl({ department: n.department, slug: n.slug });
  return n.definition ? definitionUrl({ slug: n.definition }) : `${SITE}/v1/definitions/`;
}

/**
 * Resolve a link found in the standard markdown to an absolute URL.
 * - Site paths (`/v1/adapter#metric-owners`) are absolutised, with the page's slash
 *   (`/v1/adapter/#metric-owners`).
 * - Standard files follow the website: `metrics/core.md#slug` → `/v1/metrics/core/slug/`,
 *   `cel.md#anchor` → `/v1/cel/#anchor`.
 * - Anything else (plain-text references) returns null.
 */
export function resolveDocLink(link: string): string | null {
  if (link.startsWith("/")) return slashed(`${SITE}${link}`);
  if (/^https?:\/\//.test(link)) return link;
  const [file, anchor] = link.split("#");
  if (!/^[\w/-]+\.md$/.test(file)) return null;
  const base = "/v1/" + file.replace(/\.md$/, "");
  if (!anchor) return `${SITE}${base}/`;
  return file.startsWith("metrics/") ? `${SITE}${base}/${anchor}/` : `${SITE}${base}/#${anchor}`;
}

/**
 * The rulings that ask whether two metrics are the same, each printed on the
 * comparison of that pair (2026-12-30): one question, one page. The ruling
 * stays in `RULINGS` with its question, answer and rule, and every link to it
 * goes to the comparison. The site's `_redirects` holds the old addresses.
 */
export const RULINGS_ON_COMPARISONS: Readonly<Record<string, string>> = {
  "are-billings-the-same-as-revenue": "billings-vs-revenue",
  "are-bookings-the-same-as-arr": "bookings-vs-arr",
  "is-acv-the-same-as-arr": "acv-vs-arr",
  "is-an-mql-the-same-as-an-sql": "mql-vs-sql",
  "is-arr-the-same-as-revenue": "arr-vs-revenue",
  "is-average-deal-size-the-same-as-acv": "average-deal-size-vs-acv",
  "is-carr-the-same-as-arr": "carr-vs-arr",
  "is-deferred-revenue-the-same-as-unbilled-revenue": "deferred-revenue-vs-unbilled-revenue",
  "is-logo-churn-the-same-as-revenue-churn": "logo-churn-vs-revenue-churn",
  "is-marketing-sourced-pipeline-the-same-as-marketing-influenced": "marketing-sourced-vs-marketing-influenced",
  "is-mean-time-to-resolve-the-same-as-mean-time-to-recovery": "mean-time-to-resolve-vs-mean-time-to-recovery",
  "is-renewal-rate-the-same-as-retention-rate": "renewal-rate-vs-grr",
  "is-time-to-fill-the-same-as-time-to-hire": "time-to-fill-vs-time-to-hire",
  "is-win-rate-the-same-as-close-rate": "win-rate-vs-close-rate",
};

/** The page that answers a ruling, from the site's root: its own, or the comparison that prints it (the list is `RULINGS` in rulings/index.ts). */
export function rulingPath(slug: string): string {
  const comparison = Object.hasOwn(RULINGS_ON_COMPARISONS, slug) ? RULINGS_ON_COMPARISONS[slug] : undefined;
  return comparison ? `/v1/compare/${comparison}/` : `/v1/rulings/${slug}/`;
}

export function rulingUrl(slug: string): string {
  return `${SITE}${rulingPath(slug)}`;
}

/** The calculator at /research/does-it-count/, opened on one question (a query from `questionToQuery`). */
export function calculatorUrl(query = ""): string {
  return `${SITE}/research/does-it-count/${query ? `?${query}` : ""}`;
}

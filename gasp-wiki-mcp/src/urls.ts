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
 * Pages renamed to British spelling on 2026-12-30, by slug, to the slug each had
 * before. The former slug still gives the metric its formula id
 * (`license_utilization`), which companies' mappings and policies hold, finds
 * its entry in an edition cut before the rename and answers a lookup.
 */
export const FORMER_SLUGS: Readonly<Record<string, string>> = {
  "licence-utilisation": "license-utilization",
  "realisation-rate": "realization-rate",
  "billable-utilisation": "billable-utilization",
  "total-utilisation": "total-utilization",
  "capacity-utilisation": "capacity-utilization",
  "infrastructure-utilisation": "infrastructure-utilization",
  "recognised-vs-billed": "recognized-vs-billed",
  "licence-entitlement-access-quota": "license-entitlement-access-quota",
  "customer-account-organisation": "customer-account-organization",
};
/** The slug a page had before it was renamed, or the slug itself. */
export const formerSlug = (slug: string): string => (Object.hasOwn(FORMER_SLUGS, slug) ? FORMER_SLUGS[slug] : slug);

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

/**
 * The rulings another page prints among the questions it settles (2026-12-30):
 * a ruling or a comparison on the same subject, or the metric page whose rule
 * the ruling restates. Each keeps its question, answer and rule in `RULINGS`
 * and is linked at its own heading on that page.
 */
export const RULINGS_PRINTED_ELSEWHERE: Readonly<Record<string, string>> = {
  "can-grr-be-over-100": "/v1/rulings/can-nrr-be-over-100/",
  "does-a-cancelled-meeting-count-as-booked": "/v1/metrics/sales/activity-metrics-diagnostic/",
  "does-a-partial-payment-count-as-collected": "/v1/metrics/finance/collection-rate/",
  "does-a-partner-need-a-closed-deal-to-count-as-active": "/v1/rulings/does-partner-churn-count-partners-recruited-in-the-period/",
  "does-a-slipped-deal-count-against-commit-accuracy": "/v1/rulings/does-commit-accuracy-include-deals-added-mid-period/",
  "does-acv-include-one-time-fees": "/v1/rulings/does-tcv-include-one-time-fees-and-services/",
  "does-cac-include-customer-success-costs": "/v1/rulings/does-cac-include-salaries/",
  "does-cac-include-expansion-costs": "/v1/rulings/does-cac-include-salaries/",
  "does-cac-include-onboarding-costs": "/v1/rulings/does-cac-include-salaries/",
  "does-cei-use-billings-as-credit-sales": "/v1/rulings/is-cei-the-same-as-collection-rate/",
  "does-email-bounce-rate-include-soft-bounces": "/v1/rulings/is-email-open-rate-calculated-on-emails-sent/",
  "does-employee-turnover-include-involuntary-leavers": "/v1/rulings/is-employee-turnover-calculated-on-average-headcount/",
  "does-error-rate-include-4xx-errors": "/v1/metrics/engineering/error-rate/",
  "does-first-response-time-count-an-automated-reply": "/v1/rulings/is-first-response-time-an-average/",
  "does-gross-margin-include-customer-support-costs": "/v1/rulings/does-gross-margin-include-hosting-costs/",
  "does-lead-velocity-rate-count-all-leads": "/v1/metrics/marketing/lead-velocity-rate-lvr/",
  "does-nrr-include-churned-customers": "/v1/rulings/does-nrr-include-new-customers/",
  "does-nrr-include-cross-sell": "/v1/rulings/does-nrr-include-new-customers/",
  "does-partner-influenced-revenue-include-partner-sourced-deals": "/v1/compare/partner-sourced-vs-partner-influenced/",
  "does-regrettable-turnover-include-layoffs": "/v1/rulings/is-employee-turnover-calculated-on-average-headcount/",
  "does-renewal-notification-rate-include-lapsed-contracts": "/v1/rulings/does-auto-renewal-rate-include-contracts-that-lapsed/",
  "does-revenue-per-rep-count-all-sales-staff": "/v1/metrics/sales/revenue-per-rep/",
  "does-the-burn-multiple-use-net-burn": "/v1/metrics/finance/burn-multiple/",
  "does-win-rate-include-open-deals": "/v1/compare/win-rate-vs-close-rate/",
  "is-ar-aging-measured-from-the-due-date": "/v1/metrics/revops/aging-buckets/",
  "is-channel-revenue-percentage-based-on-partner-influenced-revenue": "/v1/compare/partner-sourced-vs-partner-influenced/",
  "is-deferred-revenue-created-when-cash-is-received": "/v1/rulings/is-deferred-revenue-a-liability/",
  "is-discount-rate-an-average-of-deal-discounts": "/v1/metrics/revops/discount-rate/",
  "is-email-click-rate-calculated-on-opens": "/v1/rulings/is-email-open-rate-calculated-on-emails-sent/",
  "is-forecast-accuracy-measured-against-actual-revenue": "/v1/metrics/revops/forecast-accuracy/",
  "is-gross-margin-calculated-on-arr": "/v1/rulings/does-gross-margin-include-hosting-costs/",
  "is-invoice-cycle-time-measured-in-business-days": "/v1/metrics/revops/invoice-cycle-time/",
  "is-latency-reported-as-an-average": "/v1/metrics/engineering/latency-response-time/",
  "is-marketing-cac-calculated-on-marketing-sourced-customers": "/v1/rulings/does-cac-by-channel-include-salaries/",
  "is-mau-measured-over-a-calendar-month": "/v1/compare/dau-vs-mau/",
  "is-mttr-measured-from-detection": "/v1/compare/mean-time-to-resolve-vs-mean-time-to-recovery/",
  "is-partner-sales-cycle-measured-from-deal-registration": "/v1/rulings/is-sales-cycle-measured-from-lead-creation/",
  "is-pipeline-coverage-based-on-weighted-pipeline": "/v1/rulings/is-pipeline-value-weighted/",
  "is-quote-cycle-time-an-average": "/v1/metrics/revops/quote-cycle-time/",
  "is-runway-calculated-on-net-burn": "/v1/compare/burn-rate-vs-runway/",
  "is-the-magic-number-calculated-on-arr": "/v1/metrics/finance/magic-number/",
  "is-the-rule-of-40-calculated-on-revenue-growth": "/v1/rulings/does-the-rule-of-40-use-ebitda-margin/",
};

/** The page that answers a ruling, from the site's root: its own, the comparison that prints it or its heading on another page (the list is `RULINGS` in rulings/index.ts). */
export function rulingPath(slug: string): string {
  if (Object.hasOwn(RULINGS_PRINTED_ELSEWHERE, slug)) return `${RULINGS_PRINTED_ELSEWHERE[slug]}#${slug}`;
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

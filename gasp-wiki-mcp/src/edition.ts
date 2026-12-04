/**
 * Editions of the GASP Standard.
 *
 * The text under standard/ is the working text and changes whenever a rule does.
 * An edition is a named copy of it, fixed on its effective date, for a document
 * that has to cite a definition that stays put. Cutting one writes three things
 * under standard/editions/:
 *
 *   <name>.md       every Markdown file of the standard in one document, then the
 *                   canonical formulas and the datasets and fields they read
 *   editions.json   the list: name, effective date, tag, the document's sha256, a
 *                   hash of the source files and the DOI once one is minted
 *   CITATION.cff    how to cite the latest edition (the mirror serves it at its root)
 *
 * Inside the document every heading carries an anchor `<file>.<slug>`
 * (`finance.burn-multiple`), the slug being the one the metric's page uses, and
 * every link between the standard's files points at one of those anchors. A file's
 * title and each appendix take `section.<name>`. Every anchor has a dot in it, which
 * the id a Markdown renderer derives from a heading never has, so a rendered page
 * holds each id once. A link that resolves to nothing stops the cut.
 *
 * `npm run edition` (scripts/edition.ts) is the command, over `cutEdition`,
 * `recordDoi` and `checkEditions` here. Nothing reads the site: a mirror holding
 * standard/ and this package cuts and checks editions.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { slashed } from "./urls.js";

export interface Edition {
  /** Year and month of the cut, "2026.12". */
  name: string;
  /** The day the text was fixed, YYYY-MM-DD. */
  effectiveDate: string;
  /** The tag in the public repository that holds every file at this edition. */
  tag: string;
  /** sha256 of standard/editions/<name>.md. */
  sha256: string;
  /** Hash of the standard's source files at the cut (`sourceHash`). */
  sourceHash: string;
  /** The DOI of the archived release, once minted. */
  doi: string | null;
}

export const EDITION_NAME = /^\d{4}\.(0[1-9]|1[0-2])$/;
export const SITE = "https://gaspwiki.com";
export const REPOSITORY = "https://github.com/GASP-Standard/standard";

/** The Markdown files of the standard in the order the document prints them. */
export const EDITION_FILES = [
  "overview.md",
  "definitions.md",
  "metrics/core.md",
  "metrics/sales.md",
  "metrics/marketing.md",
  "metrics/customer-success.md",
  "metrics/support.md",
  "metrics/onboarding.md",
  "metrics/product.md",
  "metrics/engineering.md",
  "metrics/finance.md",
  "metrics/revops.md",
  "metrics/people.md",
  "metrics/partnerships.md",
  "metrics/professional-services.md",
  "relationships.md",
  "cel.md",
  "atl.md",
];

/** gasp-wiki-mcp/{src,build}/edition.js -> gasp-wiki-mcp -> repository root */
export function repoRoot(): string {
  return join(new URL(".", import.meta.url).pathname, "..", "..");
}

export const editionsDir = (root: string): string => join(root, "standard", "editions");
export const editionPath = (root: string, name: string): string => join(editionsDir(root), `${name}.md`);
export const editionUrl = (name: string): string => `${SITE}/editions/${name}/`;
export const editionTagUrl = (edition: Pick<Edition, "tag">): string => `${REPOSITORY}/tree/${edition.tag}`;

/** The editions, oldest first. An empty list before the first cut. */
export function readEditions(root: string): Edition[] {
  const path = join(editionsDir(root), "editions.json");
  if (!existsSync(path)) return [];
  return (JSON.parse(readFileSync(path, "utf-8")) as { editions: Edition[] }).editions;
}

export function latestEdition(root: string): Edition | null {
  const all = readEditions(root);
  return all.length ? all[all.length - 1] : null;
}

export const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

/**
 * One hash over the standard's own files: every file directly under standard/ and
 * standard/metrics/. The derived exports and the editions sit in subdirectories
 * and stay out, so the hash moves when the canon does and at no other time.
 */
export function sourceHash(root: string): string {
  const dir = join(root, "standard");
  const files = [
    ...readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile()),
    ...readdirSync(join(dir, "metrics")).map((f) => `metrics/${f}`),
  ].sort();
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update("\0").update(readFileSync(join(dir, file))).update("\0");
  return hash.digest("hex");
}

/** The slug a metric's page and a definition's page use for a heading. */
export function headingSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

/** The slug a Markdown renderer gives a heading, which the standard's own links are written against. */
function renderedSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
    .replace(/ /g, "-");
}

const plainText = (heading: string): string =>
  heading
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*]/g, "")
    .trim();

const fileKey = (file: string): string => posix.basename(file, ".md");
/** The anchor of a file's title or of an appendix. */
export const sectionAnchor = (name: string): string => `section.${name}`;

interface Heading {
  line: number;
  depth: number;
  text: string;
  id: string;
}

interface SourceFile {
  file: string;
  key: string;
  title: string;
  lines: string[];
  headings: Heading[];
  /** Every slug a link may use for a heading in this file, to its anchor. */
  anchors: Map<string, string>;
}

/** The lines of a file outside fenced code, with their index. */
function* proseLines(lines: string[]): Generator<[number, string]> {
  let fence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) {
      fence = !fence;
      continue;
    }
    if (!fence) yield [i, lines[i]];
  }
}

function readSource(root: string, file: string): SourceFile {
  const key = fileKey(file);
  const lines = readFileSync(join(root, "standard", file), "utf-8").replace(/\s+$/, "").split("\n");
  const headings: Heading[] = [];
  const anchors = new Map<string, string>();
  const used = new Set<string>();
  for (const [line, text] of proseLines(lines)) {
    const m = /^(#{1,5})\s+(.+?)\s*$/.exec(text);
    if (!m) continue;
    const plain = plainText(m[2]);
    // The file's title is the file's section; a repeated heading takes a number.
    let id = headings.length === 0 ? sectionAnchor(key) : `${key}.${headingSlug(plain)}`;
    for (let n = 2; used.has(id); n++) id = `${key}.${headingSlug(plain)}-${n}`;
    used.add(id);
    headings.push({ line, depth: m[1].length, text: m[2], id });
    for (const slug of [headingSlug(plain), renderedSlug(plain)]) if (!anchors.has(slug)) anchors.set(slug, id);
  }
  if (!headings.length || headings[0].depth !== 1) throw new Error(`${file}: expected a title heading first`);
  return { file, key, title: plainText(headings[0].text), lines, headings, anchors };
}

/** Rewrite one link target written in `from` to its address inside the document. */
function resolveLink(target: string, from: SourceFile, sources: Map<string, SourceFile>, root: string, tag: string): string {
  if (/^(https?:|mailto:)/.test(target)) return target;
  const [path, fragment] = target.split("#") as [string, string | undefined];
  const anchorIn = (source: SourceFile): string => {
    if (!fragment) return `#${sectionAnchor(source.key)}`;
    const id = source.anchors.get(fragment);
    if (!id) throw new Error(`${from.file}: link ${target} names no heading in ${source.file}`);
    return `#${id}`;
  };
  if (!path) return anchorIn(from);
  if (path.startsWith("/")) {
    // A site address. /v1/cel and /v1/atl are files of this document; the rest are pages of the site.
    const source = sources.get(`${path.replace(/^\/v1\//, "").replace(/\/$/, "")}.md`);
    if (source && (!fragment || source.anchors.has(fragment))) return anchorIn(source);
    return slashed(`${SITE}${target}`);
  }
  const resolved = posix.normalize(posix.join(posix.dirname(from.file), path));
  const source = sources.get(resolved);
  if (source) return anchorIn(source);
  if (resolved.startsWith("..") || !existsSync(join(root, "standard", resolved))) {
    throw new Error(`${from.file}: link ${target} names no file of the standard`);
  }
  // A data file: the copy the edition's tag holds.
  return `${REPOSITORY}/blob/${tag}/standard/${resolved}${fragment ? `#${fragment}` : ""}`;
}

const LINK = /\]\(([^)\s]+)\)/g;

/** A line of prose with its links rewritten, leaving code spans as written. */
function rewriteLinks(line: string, resolve: (target: string) => string): string {
  return line
    .split(/(`[^`]*`)/)
    .map((part) => (part.startsWith("`") ? part : part.replace(LINK, (_, target: string) => `](${resolve(target)})`)))
    .join("");
}

/** One file as a part of the document: headings one level down with their anchors, links rewritten. */
function renderSource(source: SourceFile, sources: Map<string, SourceFile>, root: string, tag: string): string {
  const out = [...source.lines];
  const headingAt = new Map(source.headings.map((h) => [h.line, h]));
  const resolve = (target: string): string => resolveLink(target, source, sources, root, tag);
  for (const [i, line] of proseLines(source.lines)) {
    const heading = headingAt.get(i);
    out[i] = heading
      ? `${"#".repeat(heading.depth + 1)} <a id="${heading.id}"></a>${rewriteLinks(heading.text, resolve)}`
      : rewriteLinks(line, resolve);
  }
  return out.join("\n");
}

const cell = (text: string): string => text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const code = (text: string): string => `\`${text}\``;

interface FormulaEntry {
  formula?: string;
  unit?: string;
  notes?: string;
  notComputable?: string;
  forms?: Record<string, string>;
  variants?: Record<string, string>;
  breakdown?: unknown;
  breakdowns?: Record<string, unknown>;
}

function formulasAppendix(root: string): string {
  const { formulas } = JSON.parse(readFileSync(join(root, "standard", "formulas.json"), "utf-8")) as {
    formulas: Record<string, FormulaEntry>;
  };
  const show = (value: unknown): string => (typeof value === "string" ? value : JSON.stringify(value));
  const parts = [
    `## <a id="${sectionAnchor("formulas")}"></a>Canonical formulas`,
    "Each metric's formula in the GASP formula grammar, keyed by formula id: the metric's graph node id, or its slug with underscores. A `metric.` reference names another formula by that id and a `field.` reference names a field in the table at the end. A ratio is unscaled and its unit is stated beside the id.",
  ];
  for (const [id, entry] of Object.entries(formulas)) {
    const rows: [string, string][] = [];
    if (entry.formula) rows.push(["formula", entry.formula]);
    for (const [form, text] of Object.entries(entry.forms ?? {})) rows.push([`form ${form}`, text]);
    for (const [variant, text] of Object.entries(entry.variants ?? {})) rows.push([`variant ${variant}`, text]);
    if (entry.breakdown !== undefined) rows.push(["breakdown", show(entry.breakdown)]);
    for (const [name, by] of Object.entries(entry.breakdowns ?? {})) rows.push([`breakdown ${name}`, show(by)]);
    if (entry.notComputable) rows.push(["not computable", entry.notComputable]);
    parts.push(
      `<a id="formula.${id}"></a>${code(id)}${entry.unit ? `, ${entry.unit}` : ""}`,
      ["```text", ...rows.map(([label, text]) => `${label}: ${text}`), "```"].join("\n"),
    );
    if (entry.notes) parts.push(entry.notes);
  }
  return parts.join("\n\n");
}

interface OntologyField {
  id: string;
  type: string;
  datasets: string[];
  values?: string[];
  description: string;
}

interface OntologyDataset {
  kind: string;
  date?: string;
  key?: string | string[];
  cel?: string;
  activeWhen?: string;
}

function ontologyAppendix(root: string): string {
  const ontology = JSON.parse(readFileSync(join(root, "standard", "ontology.json"), "utf-8")) as {
    fields: OntologyField[];
    datasets: Record<string, OntologyDataset>;
  };
  const list = (value: string | string[] | undefined): string => (value === undefined ? "" : [value].flat().map(code).join(", "));
  return [
    `## <a id="${sectionAnchor("datasets")}"></a>Datasets`,
    "The logical tables the formulas read. An event dataset holds one row an event, a snapshot one row a key a day and a fact one row a measurement. A cohort is the keys a dataset counts as active on a day.",
    [
      "| Dataset | Kind | Date | Key | Event class | Active when |",
      "|---|---|---|---|---|---|",
      ...Object.entries(ontology.datasets).map(
        ([id, d]) =>
          `| <a id="dataset.${id}"></a>${code(id)} | ${d.kind} | ${list(d.date)} | ${list(d.key)} | ${d.cel ?? ""} | ${d.activeWhen ? code(cell(d.activeWhen)) : ""} |`,
      ),
    ].join("\n"),
    `## <a id="${sectionAnchor("fields")}"></a>Fields`,
    "Every field a formula may read, with the datasets that carry it and the values an enum field takes.",
    [
      "| Field | Type | Datasets | Values | Description |",
      "|---|---|---|---|---|",
      ...ontology.fields.map(
        (f) =>
          `| <a id="field.${f.id}"></a>${code(f.id)} | ${f.type} | ${list(f.datasets)} | ${list(f.values)} | ${cell(f.description)} |`,
      ),
    ].join("\n"),
  ].join("\n\n");
}

/** The whole document of an edition, from the files under standard/ as they stand. */
export function editionDocument(root: string, edition: Pick<Edition, "name" | "effectiveDate" | "tag">): string {
  const sources = new Map(EDITION_FILES.map((file) => [file, readSource(root, file)]));
  const keys = new Set([...sources.values()].map((s) => s.key));
  if (keys.size !== sources.size) throw new Error("two files of the standard share a name");
  const { name, effectiveDate, tag } = edition;
  const contents = [
    ...[...sources.values()].map((s) => `- [${s.title}](#${sectionAnchor(s.key)})`),
    `- [Canonical formulas](#${sectionAnchor("formulas")})`,
    `- [Datasets](#${sectionAnchor("datasets")})`,
    `- [Fields](#${sectionAnchor("fields")})`,
  ];
  const document = [
    `# GASP Standard ${name}`,
    `Edition ${name} of the GASP Standard (Generally Accepted SaaS Principles), effective ${effectiveDate}. It holds the whole text of the standard as it stood on that day, then the canonical formulas and the datasets and fields they read.`,
    `An edition is fixed. The working text at [gaspwiki.com](${SITE}/v1/overview/) changes between editions, so a contract, a board pack or a paper that needs a definition to stay put cites an edition by name.`,
    `**Cite as:** GASP Standard ${name} (effective ${effectiveDate}). ${editionUrl(name)}`,
    `**Files:** the tag [${code(tag)}](${editionTagUrl(edition)}) in the public repository holds every file of the standard at this edition.`,
    `**Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Maintained by Gareth O'Shea.`,
    `## <a id="${sectionAnchor("contents")}"></a>Contents`,
    contents.join("\n"),
    ...[...sources.values()].map((s) => renderSource(s, sources, root, tag)),
    formulasAppendix(root),
    ontologyAppendix(root),
  ].join("\n\n");
  return `${document}\n`;
}

/** Every anchor a document defines. */
export function documentAnchors(document: string): Set<string> {
  return new Set([...document.matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]));
}

/** A metric's anchor in the document: its department's file and the slug of its page. */
export const metricAnchor = (metric: { department: string; slug: string }): string =>
  `${metric.department.toLowerCase().replace(/\s+/g, "-")}.${metric.slug}`;

/** A glossary term's anchor in the document. */
export const definitionAnchor = (slug: string): string => `definitions.${slug}`;

/** CITATION.cff for the latest edition. GitHub prints "Cite this repository" from it. */
export function citationCff(edition: Edition): string {
  const [year, month] = edition.name.split(".").map(Number);
  const lines = [
    "# Written by `npm run edition` in gasp-wiki-mcp from standard/editions/editions.json.",
    "cff-version: 1.2.0",
    `message: "To cite the GASP Standard, cite an edition by name."`,
    `title: "GASP Standard"`,
    "authors:",
    `  - family-names: "O'Shea"`,
    "    given-names: Gareth",
    `version: "${edition.name}"`,
    `date-released: "${edition.effectiveDate}"`,
    `url: "${SITE}"`,
    `repository-code: "${REPOSITORY}"`,
    "license: CC-BY-4.0",
    ...(edition.doi ? [`doi: ${edition.doi}`] : []),
    "preferred-citation:",
    "  type: standard",
    `  title: "GASP Standard ${edition.name}"`,
    "  authors:",
    `    - family-names: "O'Shea"`,
    "      given-names: Gareth",
    `  year: ${year}`,
    `  month: ${month}`,
    `  date-released: "${edition.effectiveDate}"`,
    `  url: "${editionUrl(edition.name)}"`,
    ...(edition.doi ? [`  doi: ${edition.doi}`] : []),
    "  license: CC-BY-4.0",
  ];
  return `${lines.join("\n")}\n`;
}

export function editionsJson(editions: Edition[]): string {
  const description =
    "Editions of the GASP Standard, oldest first. Each is the text under standard/ fixed on its effective date: the document standard/editions/<name>.md (sha256), the hash of the source files it was cut from (sourceHash), the tag that holds every file and the DOI of the archived release. Written by npm run edition in gasp-wiki-mcp; an edition that has been tagged is never rewritten.";
  return `${JSON.stringify({ description, editions }, null, 2)}\n`;
}

/** What the version file says about editions: the latest one and whether the working text has moved since. */
export function editionStatus(root: string): { edition: string; effectiveDate: string; editionUrl: string; changedSinceEdition: boolean } | null {
  const latest = latestEdition(root);
  if (!latest) return null;
  return {
    edition: latest.name,
    effectiveDate: latest.effectiveDate,
    editionUrl: editionUrl(latest.name),
    changedSinceEdition: sourceHash(root) !== latest.sourceHash,
  };
}

function writeList(root: string, editions: Edition[]): void {
  writeFileSync(join(editionsDir(root), "editions.json"), editionsJson(editions));
  writeFileSync(join(editionsDir(root), "CITATION.cff"), citationCff(editions[editions.length - 1]));
}

/**
 * Fix the text under standard/ as an edition. `recut` writes the latest edition
 * again from the text as it now stands: allowed until its tag exists in the
 * public repository, which this code cannot see, and never after.
 */
export function cutEdition(root: string, name: string, options: { date?: string; recut?: boolean } = {}): Edition {
  if (!EDITION_NAME.test(name)) throw new Error(`An edition is named by year and month, as in 2026.12. Got "${name}".`);
  const effectiveDate = options.date ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) || Number.isNaN(Date.parse(effectiveDate))) {
    throw new Error(`The effective date is written YYYY-MM-DD. Got "${effectiveDate}".`);
  }
  const editions = readEditions(root);
  const existing = editions.findIndex((e) => e.name === name);
  if (existing !== -1 && !options.recut) {
    throw new Error(`Edition ${name} exists. An edition is never rewritten once its tag exists; before that, pass --recut.`);
  }
  if (existing !== -1 && existing !== editions.length - 1) throw new Error("Only the latest edition can be cut again.");
  const earlier = existing === -1 ? editions : editions.slice(0, existing);
  const previous = earlier[earlier.length - 1];
  if (previous && (name <= previous.name || effectiveDate < previous.effectiveDate)) {
    throw new Error(`Edition ${name} (${effectiveDate}) must follow ${previous.name} (${previous.effectiveDate}).`);
  }
  const document = editionDocument(root, { name, effectiveDate, tag: name });
  const edition: Edition = { name, effectiveDate, tag: name, sha256: sha256(document), sourceHash: sourceHash(root), doi: null };
  mkdirSync(editionsDir(root), { recursive: true });
  writeFileSync(editionPath(root, name), document);
  writeList(root, [...earlier, edition]);
  return edition;
}

/** Record the DOI of an edition's archived release. */
export function recordDoi(root: string, name: string, doi: string): Edition {
  const editions = readEditions(root);
  const edition = editions.find((e) => e.name === name);
  if (!edition) throw new Error(`No edition named "${name}".`);
  if (!/^10\.\d{4,9}\/\S+$/.test(doi)) throw new Error(`A DOI reads like 10.5281/zenodo.1234567. Got "${doi}".`);
  edition.doi = doi;
  writeList(root, editions);
  return edition;
}

/** What is wrong with the editions on disk: a document that differs from its sha256, a stale CITATION.cff. */
export function checkEditions(root: string): string[] {
  const editions = readEditions(root);
  const problems = editions
    .filter((e) => !existsSync(editionPath(root, e.name)) || sha256(readFileSync(editionPath(root, e.name), "utf-8")) !== e.sha256)
    .map((e) => `standard/editions/${e.name}.md differs from the sha256 in editions.json`);
  const latest = editions[editions.length - 1];
  const citation = join(editionsDir(root), "CITATION.cff");
  if (latest && (!existsSync(citation) || readFileSync(citation, "utf-8") !== citationCff(latest))) {
    problems.push("standard/editions/CITATION.cff differs from the latest edition");
  }
  return problems;
}

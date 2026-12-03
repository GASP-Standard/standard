import { describe, it, expect } from "vitest";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { loadStandard } from "../src/loader.js";
import {
  EDITION_FILES,
  EDITION_NAME,
  checkEditions,
  citationCff,
  cutEdition,
  definitionAnchor,
  documentAnchors,
  editionDocument,
  editionPath,
  editionStatus,
  editionUrl,
  editionsDir,
  latestEdition,
  metricAnchor,
  readEditions,
  recordDoi,
  sectionAnchor,
  sha256,
  sourceHash,
} from "../src/edition.js";

const root = join(new URL(".", import.meta.url).pathname, "..", "..");
const data = loadStandard();
const draft = editionDocument(root, { name: "2099.01", effectiveDate: "2099-01-31", tag: "2099.01" });

/** Link targets in the prose of a document: outside fenced code and code spans. */
function linkTargets(document: string): string[] {
  const targets: string[] = [];
  let fence = false;
  for (const line of document.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    else if (!fence) {
      for (const part of line.split(/(`[^`]*`)/)) {
        if (!part.startsWith("`")) targets.push(...[...part.matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1]));
      }
    }
  }
  return targets;
}

/** A copy of the standard's own files in a scratch root, with no editions. */
function scratchRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), "gasp-edition-"));
  cpSync(join(root, "standard"), join(dir, "standard"), {
    recursive: true,
    filter: (source) => !/\/standard\/(exports|editions)(\/|$)/.test(source),
  });
  return dir;
}

describe("the edition document, from the working text", () => {
  it("prints every Markdown file of the standard", () => {
    const onDisk = [
      ...readdirSync(join(root, "standard")).filter((f) => f.endsWith(".md")),
      ...readdirSync(join(root, "standard", "metrics")).map((f) => `metrics/${f}`),
    ];
    expect([...EDITION_FILES].sort()).toEqual(onDisk.sort());
  });

  it("gives every anchor once, each with a dot no rendered heading id has", () => {
    const ids = [...draft.matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    expect(ids.filter((id) => !/^[a-z-]+\.[a-z0-9_-]+$/.test(id))).toEqual([]);
    for (const section of ["contents", "core", "definitions", "formulas", "datasets", "fields"]) expect(ids).toContain(sectionAnchor(section));
  });

  it("holds every link: an anchor in the document or a full address", () => {
    const anchors = documentAnchors(draft);
    const targets = linkTargets(draft);
    expect(targets.length).toBeGreaterThan(400);
    expect(targets.filter((t) => (t.startsWith("#") ? !anchors.has(t.slice(1)) : !/^(https?:|mailto:)/.test(t)))).toEqual([]);
  });

  it("points a data file at the copy under the edition's tag", () => {
    expect(draft).toContain("](https://github.com/GASP-Standard/standard/blob/2099.01/standard/taxonomy.json)");
  });

  it("anchors every metric, definition, formula, dataset and field", () => {
    const anchors = documentAnchors(draft);
    const expected = [
      ...data.metrics.map(metricAnchor),
      ...data.definitions.map((d) => definitionAnchor(d.slug)),
      ...Object.keys(data.formulas ?? {}).map((id) => `formula.${id}`),
      ...Object.keys(data.ontology!.datasets).map((id) => `dataset.${id}`),
      ...data.ontology!.fields.map((f) => `field.${f.id}`),
    ];
    expect(expected.filter((id) => !anchors.has(id))).toEqual([]);
  });

  it("prints each file's lines, a heading one level down", () => {
    const lines = new Set(draft.split("\n"));
    const core = readFileSync(join(root, "standard", "metrics", "core.md"), "utf-8").split("\n");
    const plain = core.filter((l) => l.trim() && !l.startsWith("#") && !l.includes("]("));
    expect(plain.filter((l) => !lines.has(l))).toEqual([]);
    expect(draft).toContain('#### <a id="core.mrr-monthly-recurring-revenue"></a>MRR (Monthly Recurring Revenue)');
    expect(draft).toContain('## <a id="section.core"></a>Core Business Metrics');
    expect(draft.split("\n").filter((l) => /^#{7,}\s/.test(l))).toEqual([]);
  });

  it("prints every canonical formula with its forms", () => {
    const formulas = data.formulas!;
    expect(draft).toContain(`formula: ${formulas.burn_multiple.formula}`);
    expect(draft).toContain(`form O: ${formulas.nrr.forms!.O}`);
    expect(draft).toContain("breakdown by_segment: field.segment");
  });

  it("is the same text on every run and names its edition and day", () => {
    expect(editionDocument(root, { name: "2099.01", effectiveDate: "2099-01-31", tag: "2099.01" })).toBe(draft);
    expect(draft.startsWith("# GASP Standard 2099.01\n")).toBe(true);
    expect(draft).toContain("**Cite as:** GASP Standard 2099.01 (effective 2099-01-31). https://gaspwiki.com/editions/2099.01/");
  });

  it("adds no em or en dash to the lines the standard's files hold", () => {
    const ours = draft.split("\n").filter((l) => /[–—]/.test(l));
    const theirs = new Set(EDITION_FILES.flatMap((f) => readFileSync(join(root, "standard", f), "utf-8").split("\n")));
    expect(ours.filter((l) => !theirs.has(l))).toEqual([]);
  });
});

describe("the editions on disk", () => {
  const editions = readEditions(root);

  it("are intact: each document has the sha256 the list gives and CITATION.cff names the latest", () => {
    expect(checkEditions(root)).toEqual([]);
  });

  it("are named by year and month, in order, each tagged by its name", () => {
    for (const e of editions) {
      expect(e.name).toMatch(EDITION_NAME);
      expect(e.tag).toBe(e.name);
      expect(e.effectiveDate.slice(0, 7)).toBe(e.name.replace(".", "-"));
      expect(readFileSync(editionPath(root, e.name), "utf-8").startsWith(`# GASP Standard ${e.name}\n`)).toBe(true);
    }
    expect(editions.map((e) => e.name)).toEqual(editions.map((e) => e.name).sort());
    expect(editions.map((e) => e.effectiveDate)).toEqual(editions.map((e) => e.effectiveDate).sort());
  });

  it("hold nothing but the list, the citation file and one document an edition", () => {
    if (!existsSync(editionsDir(root))) return;
    expect(readdirSync(editionsDir(root)).sort()).toEqual(["CITATION.cff", "editions.json", ...editions.map((e) => `${e.name}.md`)].sort());
  });

  it("the version file names the latest edition and says whether the text has moved since", () => {
    const path = join(root, "gasp-wiki-mcp", "build", "standard-version.json");
    const latest = latestEdition(root);
    if (!existsSync(path) || !latest) return;
    const version = JSON.parse(readFileSync(path, "utf-8"));
    expect(version.edition).toBe(latest.name);
    expect(version.effectiveDate).toBe(latest.effectiveDate);
    expect(version.editionUrl).toBe(editionUrl(latest.name));
    expect(typeof version.changedSinceEdition).toBe("boolean");
  });
});

// GitHub shows "Cite this repository" and Zenodo reads the metadata of a release
// from CITATION.cff at the root of the public repository.
const MIRROR_WORKFLOW = join(root, ".github", "workflows", "mirror.yml");

describe.skipIf(!existsSync(MIRROR_WORKFLOW))("the public repository", () => {
  it("gets CITATION.cff at its root and a governance file that states the edition rule", () => {
    expect(readFileSync(MIRROR_WORKFLOW, "utf-8")).toContain("cp standard/editions/CITATION.cff /tmp/public/CITATION.cff");
    const governance = readFileSync(join(root, "mirror", "GOVERNANCE.md"), "utf-8");
    expect(governance).toContain("standard/editions/editions.json");
    expect(governance).toContain("https://gaspwiki.com/editions/<name>/");
    expect(governance).not.toMatch(/\/v2\/|cases so far/);
  });

  it("has a README that cites the latest edition, with its day and its DOI", () => {
    const latest = latestEdition(root)!;
    const readme = readFileSync(join(root, "mirror", "README.md"), "utf-8");
    const cite = readme.slice(readme.indexOf("## Cite it"), readme.indexOf("## Work on it"));
    expect(cite).toContain(`GASP Standard ${latest.name}, effective ${latest.effectiveDate}, ${editionUrl(latest.name)}`);
    if (latest.doi) expect(cite).toContain(`[${latest.doi}](https://doi.org/${latest.doi})`);
    else expect(cite).not.toContain("doi.org");
  });
});

describe("cutting an edition", () => {
  it("writes the document, the list and the citation file, and sees the text move afterwards", () => {
    const dir = scratchRoot();
    expect(editionStatus(dir)).toBeNull();
    expect(checkEditions(dir)).toEqual([]);

    const first = cutEdition(dir, "2027.03", { date: "2027-03-15" });
    expect(readEditions(dir)).toEqual([first]);
    expect(sha256(readFileSync(editionPath(dir, "2027.03"), "utf-8"))).toBe(first.sha256);
    expect(first.sourceHash).toBe(sourceHash(dir));
    expect(checkEditions(dir)).toEqual([]);
    expect(editionStatus(dir)).toEqual({
      edition: "2027.03",
      effectiveDate: "2027-03-15",
      editionUrl: "https://gaspwiki.com/editions/2027.03/",
      changedSinceEdition: false,
    });

    // A change to the working text leaves the edition as it was and shows in the status.
    const core = join(dir, "standard", "metrics", "core.md");
    writeFileSync(core, readFileSync(core, "utf-8").replace("normalised to a monthly value", "normalised to one month"));
    expect(editionStatus(dir)!.changedSinceEdition).toBe(true);
    expect(checkEditions(dir)).toEqual([]);
    expect(readFileSync(editionPath(dir, "2027.03"), "utf-8")).toContain("normalised to a monthly value");

    // The same name again is refused; a recut takes the text as it now stands.
    expect(() => cutEdition(dir, "2027.03", { date: "2027-03-20" })).toThrow(/exists/);
    const again = cutEdition(dir, "2027.03", { date: "2027-03-20", recut: true });
    expect(readEditions(dir)).toEqual([again]);
    expect(readFileSync(editionPath(dir, "2027.03"), "utf-8")).toContain("normalised to one month");

    // A later edition follows; an earlier name or day is refused, and only the latest is cut again.
    expect(() => cutEdition(dir, "2027.01", { date: "2027-04-01" })).toThrow(/must follow/);
    expect(() => cutEdition(dir, "2027.06", { date: "2027-03-01" })).toThrow(/must follow/);
    cutEdition(dir, "2027.06", { date: "2027-06-30" });
    expect(readEditions(dir).map((e) => e.name)).toEqual(["2027.03", "2027.06"]);
    expect(() => cutEdition(dir, "2027.03", { date: "2027-07-01", recut: true })).toThrow(/latest/);
    expect(readFileSync(join(editionsDir(dir), "CITATION.cff"), "utf-8")).toBe(citationCff(readEditions(dir)[1]));

    // A document that no longer matches its sha256 is reported.
    writeFileSync(editionPath(dir, "2027.03"), "# GASP Standard 2027.03\n");
    expect(checkEditions(dir)).toEqual(["standard/editions/2027.03.md differs from the sha256 in editions.json"]);
  });

  it("refuses a name or a date it cannot read", () => {
    const dir = scratchRoot();
    for (const name of ["2027", "2027.13", "2027.3", "v2027.03", ""]) expect(() => cutEdition(dir, name), name).toThrow(/year and month/);
    expect(() => cutEdition(dir, "2027.03", { date: "15 March 2027" })).toThrow(/YYYY-MM-DD/);
    expect(readEditions(dir)).toEqual([]);
  });

  it("stops on a link that names no heading", () => {
    const dir = scratchRoot();
    const core = join(dir, "standard", "metrics", "core.md");
    writeFileSync(core, `${readFileSync(core, "utf-8")}\nSee [a metric](finance.md#no-such-metric).\n`);
    expect(() => cutEdition(dir, "2027.03")).toThrow(/finance\.md#no-such-metric names no heading/);
    expect(readEditions(dir)).toEqual([]);
  });

  it("records a DOI in the list and the citation file", () => {
    const dir = scratchRoot();
    cutEdition(dir, "2027.03", { date: "2027-03-15" });
    expect(() => recordDoi(dir, "2027.03", "zenodo.123")).toThrow(/DOI/);
    expect(() => recordDoi(dir, "2027.04", "10.5281/zenodo.123")).toThrow(/No edition/);
    const edition = recordDoi(dir, "2027.03", "10.5281/zenodo.1234567");
    expect(readEditions(dir)[0].doi).toBe("10.5281/zenodo.1234567");
    const cff = parse(readFileSync(join(editionsDir(dir), "CITATION.cff"), "utf-8"));
    expect(cff.doi).toBe("10.5281/zenodo.1234567");
    expect(cff["preferred-citation"]).toMatchObject({ type: "standard", title: "GASP Standard 2027.03", year: 2027, month: 3, doi: "10.5281/zenodo.1234567" });
    expect(cff.version).toBe("2027.03");
    expect(checkEditions(dir)).toEqual([]);
    expect(edition.sha256).toBe(sha256(readFileSync(editionPath(dir, "2027.03"), "utf-8")));
  });
});

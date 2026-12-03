/**
 * npm run edition -- cut <name> [--date YYYY-MM-DD] [--recut]
 * npm run edition -- doi <name> <doi>
 * npm run edition -- check
 *
 * `cut` fixes the text under standard/ as an edition (src/edition.ts): it writes
 * standard/editions/<name>.md, adds the edition to editions.json and rewrites
 * CITATION.cff. The date defaults to today. `--recut` writes the latest edition
 * again from the text as it now stands, which is allowed until its tag exists in
 * the public repository and never after.
 *
 * `doi` records the DOI of an edition's archived release.
 *
 * `check` holds every edition's document to its sha256 and CITATION.cff to the
 * list, and says whether the working text has changed since the latest edition.
 */
import { checkEditions, cutEdition, editionStatus, readEditions, recordDoi, repoRoot } from "../src/edition.js";

const root = repoRoot();
const [command, ...rest] = process.argv.slice(2);
const option = (name: string): string | undefined => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);

try {
  if (command === "cut") {
    const edition = cutEdition(root, rest[0] ?? "", { date: option("--date"), recut: rest.includes("--recut") });
    console.log(`Cut GASP Standard ${edition.name}, effective ${edition.effectiveDate}: standard/editions/${edition.name}.md`);
  } else if (command === "doi") {
    const edition = recordDoi(root, rest[0] ?? "", rest[1] ?? "");
    console.log(`Recorded ${edition.doi} for GASP Standard ${edition.name}.`);
  } else if (command === "check") {
    const problems = checkEditions(root);
    if (problems.length) throw new Error(problems.join("\n"));
    const status = editionStatus(root);
    console.log(
      status
        ? `${readEditions(root).length} edition(s) intact. The working text ${status.changedSinceEdition ? "has changed" : "is unchanged"} since ${status.edition}.`
        : "No edition has been cut.",
    );
  } else {
    throw new Error("Usage: npm run edition -- cut <name> [--date YYYY-MM-DD] [--recut] | doi <name> <doi> | check");
  }
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}

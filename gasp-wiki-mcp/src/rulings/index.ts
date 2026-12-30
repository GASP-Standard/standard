/**
 * Rulings: one disputed question each, answered by the standard. The site
 * prints one page a ruling at /v1/rulings/<slug>, or on the comparison of the
 * same pair (`RULINGS_ON_COMPARISONS` in ../urls.ts) or among the questions
 * another page settles (`RULINGS_PRINTED_ELSEWHERE`), and the tools link them:
 * `lookup_metric` and `lookup_definition` list the rulings that name the page
 * and `classify_revenue` the rulings on the question it was asked.
 *
 * Each ruling is a question in the words a searcher types, the answer in one
 * word and one sentence, the sentences of the standard that decide it (quoted
 * word for word from the named file under /standard/) and, where the question
 * is about a contract or a change to one, the input the engine answers
 * (assessContract, assessDeal and assessChange in ../recurring.ts). The
 * handwritten words are the question, its other phrasings and the answer
 * sentence.
 *
 * test/rulings.test.ts holds every quoted sentence to its file, every answer
 * word to the engine's word for the same input and every link to a page.
 * This module reads no file, so the site imports it from the build.
 */
import { MIN_TERM_MONTHS, assessChange, assessContract, assessDeal, type Assessment, type ChangeAssessment, type ContractQuestion, type Place, type PlaceId } from "../recurring.js";
import { RULINGS_ON_COMPARISONS, RULINGS_PRINTED_ELSEWHERE, rulingPath } from "../urls.js";
import type { AnswerWord, EngineInput, PageRef, Ruling } from "./types.js";
import { RECURRING } from "./recurring-revenue.js";
import { RETENTION } from "./retention.js";
import { EFFICIENCY } from "./efficiency.js";
import { BOOKINGS } from "./bookings.js";
import { OPERATIONS } from "./operations.js";
import { REVOPS } from "./revops.js";
import { GTM } from "./gtm.js";
import { DELIVERY } from "./delivery.js";

export { REFERENCE_LABELS, TOPICS } from "./types.js";
export type { AnswerWord, EngineInput, PageRef, Reference, ReferenceLabel, Ruling, StandardFile, Topic } from "./types.js";
export { RULINGS_ON_COMPARISONS, RULINGS_PRINTED_ELSEWHERE, rulingPath };

/** Every ruling, in the order the index prints them within a topic */
export const RULINGS: Ruling[] = [...RECURRING, ...RETENTION, ...EFFICIENCY, ...BOOKINGS, ...REVOPS, ...OPERATIONS, ...GTM, ...DELIVERY];

/** A ruling by its slug */
export function rulingBySlug(slug: string): Ruling | undefined {
  return RULINGS.find((r) => r.slug === slug);
}

/** The address of a page of the standard, from the site's root */
export function pageHref(page: PageRef): string {
  if ("metric" in page) return `/v1/metrics/${page.metric[0].toLowerCase().replace(/\s+/g, "-")}/${page.metric[1]}/`;
  if ("definition" in page) return `/v1/definitions/${page.definition}/`;
  return `/v1/cel/#${page.cel}`;
}

/** The rulings whose pages name this page of the standard, in the order of RULINGS */
export function rulingsForPage(page: PageRef): Ruling[] {
  const href = pageHref(page);
  return RULINGS.filter((r) => r.pages.some((p) => pageHref(p) === href));
}

/** The answer word for each way the engine says a contract reaches a metric */
export const ANSWER_WORDS: Record<Place["counts"], AnswerWord> = { yes: "Yes", part: "In part", no: "No" };

const invert: Record<AnswerWord, AnswerWord> = { Yes: "No", No: "Yes", "In part": "In part" };

const wordOfPlace = (places: Place[], id: PlaceId): AnswerWord | undefined => {
  const p = places.find((x) => x.id === id);
  return p ? ANSWER_WORDS[p.counts] : undefined;
};

/**
 * The engine's answer to the metric a ruling reads, as the ruling's word.
 * Undefined when the engine names no such metric. For a contract with several
 * lines: the word every line read gives, In part when they differ.
 */
export function engineWord(engine: EngineInput): AnswerWord | undefined {
  if ("contract" in engine) return wordOfPlace(assessContract(engine.contract).places, engine.reads);
  if ("change" in engine) {
    const word = wordOfPlace(assessChange(engine.change).places, engine.reads);
    return word && engine.stays ? invert[word] : word;
  }
  const lines = assessDeal(engine.deal).lines;
  const words: (AnswerWord | undefined)[] = engine.reads.map((i) => (i < lines.length ? ANSWER_WORDS[lines[i].verdict.counts] : undefined));
  if (words.some((w) => w === undefined)) return undefined;
  return words.every((w) => w === words[0]) ? words[0] : "In part";
}

/** One metric answered the same way for two questions: the same yes, part or no for the same reason */
const samePlace = (a: Place[], b: Place[], id: PlaceId) => {
  const x = a.find((p) => p.id === id);
  const y = b.find((p) => p.id === id);
  return x !== undefined && y !== undefined && x.counts === y.counts && x.answer === y.answer;
};

/** A ruling's engine input as the engine answers it: the lines the ruling reads and, for one contract, the metric */
interface ContractCase {
  ruling: Ruling;
  lines: Assessment[];
  reads?: PlaceId;
}

let contractCases: ContractCase[] | undefined;

function casesOfContracts(): ContractCase[] {
  contractCases ??= RULINGS.flatMap((ruling): ContractCase[] => {
    const e = ruling.engine;
    if (!e || "change" in e) return [];
    if ("contract" in e) return [{ ruling, lines: [assessContract(e.contract)], reads: e.reads }];
    const lines = assessDeal(e.deal).lines;
    return [{ ruling, lines: e.reads.flatMap((i) => (i < lines.length ? [lines[i]] : [])) }];
  });
  return contractCases;
}

const yearOrMore = (q: ContractQuestion) => q.termMonths !== undefined && q.termMonths >= MIN_TERM_MONTHS;

/** Two answers decided the same way: one kind of thing sold, one rule and one side of the 12 months */
const sameCase = (a: Assessment, b: Assessment) =>
  a.question.kind === b.question.kind && a.verdict.rule === b.verdict.rule && yearOrMore(a.question) === yearOrMore(b.question);

/**
 * The rulings on a contract the engine has answered, one Assessment a line
 * (`assessContract` gives one, `assessDeal` one for each line). A ruling
 * applies when a line it reads and a line asked about are one kind of thing
 * sold, decided by one rule on one side of the 12 months, and the metric the
 * ruling reads takes the same answer for the same reason from both. Anything
 * looser would hand a 24-month contract the ruling on a month-to-month plan,
 * or a customer with a subscription the ruling on a pay-as-you-go account.
 */
export function rulingsForContract(asked: Assessment[]): Ruling[] {
  return casesOfContracts()
    .filter(({ lines, reads }) =>
      lines.some((mine) =>
        asked.some((theirs) => {
          if (!sameCase(mine, theirs)) return false;
          return reads === undefined || samePlace(mine.places, theirs.places, reads);
        }),
      ),
    )
    .map(({ ruling }) => ruling);
}

/**
 * The rulings on a change to a running subscription the engine has answered:
 * those that ask about the same change and whose metric takes the same answer
 * for the same reason.
 */
export function rulingsForChange(asked: ChangeAssessment): Ruling[] {
  return RULINGS.filter((ruling) => {
    const e = ruling.engine;
    if (!e || !("change" in e) || e.change.change !== asked.question.change) return false;
    return samePlace(assessChange(e.change).places, asked.places, e.reads);
  });
}

/**
 * The shape of a ruling: one disputed question, the answer in one word and one
 * sentence, the sentences of the standard that decide it and, where the
 * question is about a contract or a change to one, the input the engine in
 * ../recurring.ts answers. The lists are in the files beside this one and
 * index.ts puts them together.
 */
import type { ChangeQuestion, ContractQuestion, DealQuestion, PlaceId } from '../recurring.js';

export type AnswerWord = 'Yes' | 'No' | 'In part';

/** The files under /standard/ a ruling quotes */
export type StandardFile =
  | 'metrics/core.md'
  | 'metrics/customer-success.md'
  | 'metrics/engineering.md'
  | 'metrics/finance.md'
  | 'metrics/marketing.md'
  | 'metrics/onboarding.md'
  | 'metrics/partnerships.md'
  | 'metrics/people.md'
  | 'metrics/product.md'
  | 'metrics/professional-services.md'
  | 'metrics/revops.md'
  | 'metrics/sales.md'
  | 'metrics/support.md'
  | 'definitions.md'
  | 'cel.md';

/** A page of the site that prints part of the standard */
export type PageRef =
  | { metric: [department: string, slug: string] }
  | { definition: string }
  /** A heading of /v1/cel, by its anchor */
  | { cel: string };

/**
 * The bold labels of the standard whose list a ruling may quote while the
 * sentences say the opposite of the rule: a list of mistakes. Each maps to the
 * words printed before one sentence taken from it.
 */
export const REFERENCE_LABELS = { 'Common mistakes': 'Common mistake' } as const;

export type ReferenceLabel = keyof typeof REFERENCE_LABELS;

/** Sentences of one file of the standard, as they read once bold, code marks and link targets are taken out */
export interface Reference {
  file: StandardFile;
  /** The page that prints these sentences */
  page: PageRef;
  sentences: string[];
  /**
   * The bold label the standard writes above these sentences, when it is a
   * list of mistakes. Every page and tool that prints the sentences prints
   * the label with each, so a mistake never reads as the rule.
   * test/rulings.test.ts derives it from the file for every sentence.
   */
  label?: ReferenceLabel;
}

/**
 * What the engine is asked and which of its answers the ruling states.
 * `reads` names the metric whose answer is the ruling's word: a place of a
 * contract or a change, or the lines of a contract with several. `stays`
 * marks a ruling that asks whether revenue stays where the engine answers
 * whether it moves, so the engine's No is the ruling's Yes.
 */
export type EngineInput =
  | { contract: ContractQuestion; reads: PlaceId }
  | { deal: DealQuestion; reads: number[] }
  | { change: ChangeQuestion; reads: PlaceId; stays?: true };

export const TOPICS = [
  'What counts in ARR',
  'When ARR moves',
  'Retention and customers',
  'Churn',
  'Bookings, billings and revenue',
  'Billing, collections and revenue recognition',
  'Contract value',
  'Acquisition cost and payback',
  'Margin and efficiency',
  'Sales and pipeline',
  'Forecasting, quoting and renewals',
  'Marketing',
  'Partners',
  'Product, support and satisfaction',
  'Reliability and engineering',
  'People and hiring',
  'ARR, CARR and run rate',
] as const;

export type Topic = (typeof TOPICS)[number];

export interface Ruling {
  slug: string;
  topic: Topic;
  /** The question in the words a searcher types: the page's h1 and title */
  question: string;
  /** Other searches for the same question */
  alsoAsked: string[];
  word: AnswerWord;
  /** The answer word and the rule in one sentence that stands alone: the page's first sentence and its meta description */
  answer: string;
  rule: Reference[];
  engine?: EngineInput;
  /** Quotations from outside the standard, by their key in the list the site's calculator holds (PRACTICES in gasp-wiki-frontend/src/lib/does-it-count.ts, where the site's suite checks each key) */
  practices?: string[];
  related: string[];
  pages: PageRef[];
}

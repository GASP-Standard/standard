/**
 * The rulings: one disputed question each, answered by the standard. The
 * answer sentence is handwritten, so each ruling is held here to the standard
 * it quotes and to the engine where the question is about a contract. The
 * tools link them: `lookup_metric` and `lookup_definition` list the rulings
 * that name the page and `classify_revenue` the rulings on the question asked.
 * The site's suite holds the writing rules and the built pages.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadStandard } from "../src/loader.js";
import {
  assessChange, assessContract, assessDeal, changeFromQuery, changeToQuery, dealFromQuery, dealToQuery, questionFromQuery, questionToQuery,
  type ChangeQuestion, type ContractQuestion, type DealQuestion,
} from "../src/recurring.js";
import {
  ANSWER_WORDS, REFERENCE_LABELS, RULINGS, TOPICS, engineWord, pageHref, rulingBySlug, rulingPath, rulingsForChange, rulingsForContract, rulingsForPage, type PageRef,
} from "../src/rulings/index.js";
import { createServer } from "../src/server.js";
import { formatRevenueAnswer, pageRulings, rulingLine } from "../src/tools.js";
import { SITE, definitionUrl, metricUrl, rulingUrl } from "../src/urls.js";
import type { StandardData } from "../src/types.js";

const STANDARD = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "standard");
const read = (file: string) => readFileSync(join(STANDARD, file), "utf8");

// Bold, code marks and link targets are presentation: compare the words.
const plain = (s: string) => s.replace(/\*\*/g, "").replace(/`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

// The heading anchors of a Markdown file, as the site writes them.
const anchors = (markdown: string) =>
  new Set(
    [...markdown.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) =>
      m[1].trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-"),
    ),
  );

let data: StandardData;
let metricPages: Set<string>;
let definitionPages: Set<string>;
let celAnchors: Set<string>;

beforeAll(() => {
  data = loadStandard();
  metricPages = new Set(data.metrics.map((m) => metricUrl(m)));
  definitionPages = new Set(data.definitions.map((d) => definitionUrl(d)));
  celAnchors = anchors(read("cel.md"));
});

const resolves = (page: PageRef): boolean =>
  "metric" in page ? metricPages.has(SITE + pageHref(page)) : "definition" in page ? definitionPages.has(SITE + pageHref(page)) : celAnchors.has(page.cel);

const slugs = (rulings: { slug: string }[]) => rulings.map((r) => r.slug);
const forContract = (q: ContractQuestion) => slugs(rulingsForContract([assessContract(q)]));
const forDeal = (q: DealQuestion) => slugs(rulingsForContract(assessDeal(q).lines));
const forChange = (q: ChangeQuestion) => slugs(rulingsForChange(assessChange(q)));

describe("Rulings: the list", () => {
  it("holds rulings, each under a topic the index prints, with a slug of its own", () => {
    expect(RULINGS.length).toBeGreaterThanOrEqual(100);
    for (const r of RULINGS) expect(TOPICS, r.slug).toContain(r.topic);
    expect(new Set(slugs(RULINGS)).size).toBe(RULINGS.length);
    for (const r of RULINGS) {
      expect(r.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(rulingBySlug(r.slug)).toBe(r);
    }
  });

  it("is counted in the README as it stands", () => {
    const readme = readFileSync(join(STANDARD, "..", "gasp-wiki-mcp", "README.md"), "utf8");
    expect(readme.match(/^- (\d+) rulings \(/m)?.[1]).toBe(String(RULINGS.length));
  });

  it("builds a ruling's address once, for the site and for the tools", () => {
    expect(rulingPath("is-a-6-month-contract-arr")).toBe("/v1/rulings/is-a-6-month-contract-arr/");
    expect(rulingUrl("is-a-6-month-contract-arr")).toBe(`${SITE}/v1/rulings/is-a-6-month-contract-arr/`);
  });

  it("names related rulings that exist, never itself", () => {
    const known = new Set(slugs(RULINGS));
    for (const r of RULINGS) {
      expect(r.related.length, r.slug).toBeGreaterThan(0);
      for (const s of r.related) {
        expect(known.has(s), `${r.slug} -> ${s}`).toBe(true);
        expect(s).not.toBe(r.slug);
      }
    }
  });

  it("names pages of the standard that exist, at the address the tools give them", () => {
    for (const r of RULINGS) {
      expect(r.pages.length, r.slug).toBeGreaterThan(0);
      for (const page of [...r.pages, ...r.rule.map((ref) => ref.page)]) expect(resolves(page), `${r.slug}: ${pageHref(page)}`).toBe(true);
    }
  });

  it("asks each question in 70 characters or fewer, the length a search result prints", () => {
    for (const r of RULINGS) expect(r.question.length, r.question).toBeLessThanOrEqual(70);
  });

  it("files the forecasting, quoting and renewal rulings apart from billing", () => {
    // revops.md puts these under Pipeline Operations, Quote-to-Order and Renewal Operations.
    const forecasting = RULINGS.filter((r) => r.topic === "Forecasting, quoting and renewals").map((r) => r.slug);
    expect(forecasting).toEqual(expect.arrayContaining(["is-forecast-accuracy-measured-against-actual-revenue", "is-quote-cycle-time-an-average", "does-auto-renewal-rate-include-contracts-that-lapsed"]));
    expect(RULINGS.find((r) => r.slug === "is-invoice-cycle-time-measured-in-business-days")?.topic).toBe("Billing, collections and revenue recognition");
  });

  it("begins each answer with its word", () => {
    for (const r of RULINGS) {
      expect(r.answer.startsWith(r.word), r.slug).toBe(true);
      expect(r.answer.slice(r.word.length), r.slug).toMatch(/^[.,] /);
    }
  });
});

describe("Rulings: the rule is the standard's own words", () => {
  const sources = new Map<string, string>();
  const source = (file: string) => sources.get(file) ?? sources.set(file, plain(read(file))).get(file)!;
  for (const r of RULINGS) {
    it(`${r.slug}: every sentence quoted is in the file it names`, () => {
      expect(r.rule.length).toBeGreaterThan(0);
      for (const ref of r.rule) {
        expect(ref.sentences.length, ref.file).toBeGreaterThan(0);
        for (const sentence of ref.sentences) expect(source(ref.file).includes(sentence), `${ref.file}: ${sentence}`).toBe(true);
      }
    });
  }
});

// The bold label each quoted sentence sits under in its file: the nearest
// "**Label**" that starts a line above it, reset by a heading. A sentence
// found in more than one place gives each label it sits under.
function labelsOf(markdown: string): (sentence: string) => (string | null)[] {
  let label: string | null = null;
  let text = "";
  const starts: number[] = [];
  const labels: (string | null)[] = [];
  for (const line of markdown.split("\n")) {
    if (/^#{1,6}\s/.test(line)) label = null;
    const bold = line.match(/^\*\*([^*]+?)\*\*/);
    if (bold) label = bold[1].replace(/:$/, "").trim();
    starts.push(text.length);
    labels.push(label);
    text += plain(line) + "\n";
  }
  return (sentence) => {
    const found: (string | null)[] = [];
    for (let at = text.indexOf(sentence); at >= 0; at = text.indexOf(sentence, at + 1)) {
      let k = starts.length - 1;
      while (starts[k] > at) k--;
      found.push(labels[k]);
    }
    return found;
  };
}

describe("Rulings: a sentence from a list of mistakes carries its label", () => {
  const files = new Map<string, ReturnType<typeof labelsOf>>();
  const labelled = (file: string) => files.get(file) ?? files.set(file, labelsOf(read(file))).get(file)!;
  const MISTAKES = new Set<string>(Object.keys(REFERENCE_LABELS));

  it("knows the label the standard writes over its lists of mistakes", () => {
    for (const label of MISTAKES) expect(read("metrics/core.md")).toContain(`**${label}:**`);
  });

  for (const r of RULINGS) {
    it(`${r.slug}: marks each sentence quoted from a list of mistakes, and no other`, () => {
      for (const ref of r.rule) {
        for (const sentence of ref.sentences) {
          const under = [...new Set(labelled(ref.file)(sentence))];
          expect(under.length, `${ref.file}: ${sentence}`).toBeGreaterThan(0);
          const mistakes = under.filter((l) => l !== null && /mistake/i.test(l));
          // A sentence the file prints both in and out of a list of mistakes is ambiguous: quote the other place.
          expect(mistakes.length === 0 || mistakes.length === under.length, `${sentence} sits under ${under.join(", ")}`).toBe(true);
          if (mistakes.length > 0) {
            expect(MISTAKES.has(mistakes[0]!), `the label ${mistakes[0]} needs an entry in REFERENCE_LABELS`).toBe(true);
            expect(ref.label, `${ref.file}: ${sentence}`).toBe(mistakes[0]);
          } else {
            expect(ref.label, `${ref.file}: ${sentence}`).toBeUndefined();
          }
        }
      }
    });
  }
});

describe("Rulings: the engine", () => {
  const withEngine = RULINGS.filter((r) => r.engine);

  it("gives the answer words the calculator prints", () => {
    expect(ANSWER_WORDS).toEqual({ yes: "Yes", part: "In part", no: "No" });
    expect(withEngine.length).toBeGreaterThanOrEqual(10);
  });

  for (const r of withEngine) {
    const e = r.engine!;
    it(`${r.slug}: answers as the engine answers the same input`, () => {
      expect(engineWord(e)).toBe(r.word);
    });

    it(`${r.slug}: links the calculator to a question it reads back`, () => {
      if ("contract" in e) expect(questionFromQuery(questionToQuery(e.contract))).not.toBeNull();
      else if ("change" in e) expect(changeFromQuery(changeToQuery(e.change))).not.toBeNull();
      else expect(dealFromQuery(dealToQuery(e.deal))).not.toBeNull();
    });

    it(`${r.slug}: is the one ruling on its own question`, () => {
      const found = "contract" in e ? forContract(e.contract) : "change" in e ? forChange(e.change) : forDeal(e.deal);
      expect(found).toEqual([r.slug]);
    });
  }
});

describe("Rulings: the ruling on a question the engine answered", () => {
  it("finds the ruling for the same kind of contract at another length or price", () => {
    expect(forContract({ kind: "subscription", termMonths: 3 })).toEqual(["is-a-6-month-contract-arr"]);
    expect(forContract({ kind: "subscription", termMonths: 9, contractValue: 90000, otherMrr: true })).toEqual(["is-a-6-month-contract-arr"]);
    expect(forContract({ kind: "subscription", renews: true, monthlyValue: 49 })).toEqual(["does-a-monthly-plan-count-as-arr"]);
    expect(forContract({ kind: "subscription", termMonths: 3, renews: true })).toEqual(["does-a-monthly-plan-count-as-arr"]);
    expect(forContract({ kind: "pilot", termMonths: 2, contractValue: 5000 })).toEqual(["do-paid-pilots-count-as-arr"]);
  });

  it("gives no ruling to a contract on the other side of the 12 months", () => {
    // A 24-month contract is not the month-to-month plan the ruling asks about, though both count.
    expect(forContract({ kind: "subscription", termMonths: 24, renews: true })).toEqual([]);
    expect(forContract({ kind: "subscription", termMonths: 12 })).toEqual([]);
    expect(forContract({ kind: "pilot", termMonths: 14 })).toEqual([]);
  });

  it("gives no ruling where the metric it reads takes its answer for another reason", () => {
    expect(forContract({ kind: "on_demand_usage", contractValue: 400 })).toEqual(["is-a-pay-as-you-go-customer-active"]);
    // The customer holds a subscription, so the account is an active customer and the ruling is about another one.
    expect(forContract({ kind: "on_demand_usage", contractValue: 400, otherMrr: true })).toEqual([]);
  });

  it("reads a ruling about several lines for each line it asks about", () => {
    const ruling = ["do-setup-fees-and-services-count-as-arr"];
    expect(forContract({ kind: "professional_services", contractValue: 5000 })).toEqual(ruling);
    expect(forContract({ kind: "one_time_fee", contractValue: 1500 })).toEqual(ruling);
    expect(forDeal({ lines: [{ kind: "subscription", termMonths: 24, contractValue: 48000 }, { kind: "one_time_fee", contractValue: 1500 }] })).toEqual(ruling);
    // The subscription line of that ruling's own contract is the line it does not ask about.
    expect(forContract({ kind: "subscription", termMonths: 12, renews: true })).toEqual([]);
  });

  it("gathers the rulings on each line of a contract, each once, in the order of the list", () => {
    const found = forDeal({
      lines: [
        { kind: "professional_services", contractValue: 5000 },
        { kind: "subscription", termMonths: 6, contractValue: 30000 },
        { kind: "one_time_fee", contractValue: 1500 },
      ],
    });
    expect(found).toEqual(["is-a-6-month-contract-arr", "do-setup-fees-and-services-count-as-arr"]);
  });

  it("finds the ruling on a change whatever the amounts and none for a change no ruling asks about", () => {
    expect(forChange({ change: "notice" })).toEqual(["is-churn-counted-when-notice-is-given"]);
    expect(forChange({ change: "late_payment", monthlyValue: 250 })).toEqual(["does-an-unpaid-customer-count-in-arr"]);
    expect(forChange({ change: "price_increase", monthlyValue: 900, changeMonthly: 45 })).toEqual(["does-nrr-include-price-increases"]);
    expect(forChange({ change: "temporary_discount" })).toEqual(["does-a-temporary-discount-change-nrr"]);
    expect(forChange({ change: "upgrade", monthlyValue: 1000, changeMonthly: 200 })).toEqual([]);
  });
});

describe("Rulings: the tools link them", () => {
  const sixMonths = "- [Is a 6-month contract ARR?](https://gaspwiki.com/v1/rulings/is-a-6-month-contract-arr/) No, unless it renews.";

  it("prints a ruling as its question, linked, and its answer", () => {
    const r = rulingBySlug("is-a-6-month-contract-arr")!;
    expect(rulingLine(r)).toBe(`- [${r.question}](${rulingUrl(r.slug)}) ${r.answer}`);
    expect(rulingLine(r).startsWith(sixMonths)).toBe(true);
  });

  it("classify_revenue ends a contract's answer on its rulings, ahead of the calculator link", () => {
    const text = formatRevenueAnswer(data, { kind: "subscription", termMonths: 6, contractValue: 30000 });
    expect(text).toContain(`\n\n## Rulings on this question\n\n${sixMonths}`);
    expect(text.indexOf("## Rulings on this question")).toBeGreaterThan(text.indexOf("## Every metric it reaches"));
    expect(text.indexOf("## Rulings on this question")).toBeLessThan(text.indexOf("The same question in the calculator"));
  });

  it("classify_revenue links the rulings on a contract with several lines and on a change", () => {
    const deal = formatRevenueAnswer(data, { lines: [{ kind: "subscription", termMonths: 12, renews: true, contractValue: 24000 }, { kind: "professional_services", contractValue: 5000 }] });
    expect(deal).toContain(`## Rulings on this question\n\n- [Do setup fees and professional services count as ARR?](${rulingUrl("do-setup-fees-and-services-count-as-arr")}) No.`);
    const change = formatRevenueAnswer(data, { change: "notice", monthlyValue: 1000 });
    expect(change).toContain(`## Rulings on this question\n\n- [Is churn counted when the customer gives notice?](${rulingUrl("is-churn-counted-when-notice-is-given")}) No.`);
    expect(change.indexOf("## Rulings on this question")).toBeLessThan(change.indexOf("The rule is stated under"));
  });

  it("classify_revenue prints no rulings heading where no ruling asks the question", () => {
    expect(formatRevenueAnswer(data, { kind: "subscription", termMonths: 24, renews: true, monthlyValue: 500 })).not.toContain("Rulings");
    expect(formatRevenueAnswer(data, { change: "upgrade", monthlyValue: 1000, changeMonthly: 200 })).not.toContain("Rulings");
  });

  it("lists the rulings that name a page, and nothing for a page none names", () => {
    const arr = data.metrics.find((m) => m.slug === "arr-annual-recurring-revenue")!;
    const lines = pageRulings({ metric: [arr.department, arr.slug] });
    expect(lines[0]).toBe("\n**Rulings** (disputed questions this page settles):");
    expect(lines.slice(1)).toEqual(rulingsForPage({ metric: [arr.department, arr.slug] }).map(rulingLine));
    expect(lines).toContain(rulingLine(rulingBySlug("is-a-6-month-contract-arr")!));
    expect(pageRulings({ definition: "no-such-term" })).toEqual([]);
  });

  describe("over the server", () => {
    let client: Client;
    const text = (r: { content?: unknown }): string => (r.content as Array<{ type: string; text?: string }>).map((c) => c.text ?? "").join("\n");
    const call = async (name: string, args: Record<string, unknown>) => text(await client.callTool({ name, arguments: args }));

    beforeAll(async () => {
      const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
      await createServer().connect(serverSide);
      client = new Client({ name: "test", version: "0" });
      await client.connect(clientSide);
    });

    it("lookup_metric lists the rulings that name the metric", async () => {
      const arr = await call("lookup_metric", { name: "ARR" });
      expect(arr).toContain("**Rulings** (disputed questions this page settles):");
      expect(arr).toContain(sixMonths);
      const metric = data.metrics.find((m) => m.slug === "arr-annual-recurring-revenue")!;
      for (const r of rulingsForPage({ metric: [metric.department, metric.slug] })) expect(arr, r.slug).toContain(rulingLine(r));
    });

    it("lookup_metric prints no rulings line for a metric no ruling names", async () => {
      const named = new Set(RULINGS.flatMap((r) => r.pages).map(pageHref));
      const unnamed = data.metrics.find((m) => !named.has(new URL(metricUrl(m)).pathname) && m.definition)!;
      expect(unnamed).toBeDefined();
      expect(await call("lookup_metric", { name: unnamed.slug })).not.toContain("**Rulings**");
    });

    it("lookup_definition lists the rulings that name the term", async () => {
      const runRate = await call("lookup_definition", { term: "Run-Rate Revenue" });
      expect(runRate).toContain(rulingLine(rulingBySlug("is-arr-the-same-as-run-rate")!));
    });

    it("classify_revenue links the ruling on the question it was asked", async () => {
      expect(await call("classify_revenue", { kind: "subscription", termMonths: 6, contractValue: 30000 })).toContain(sixMonths);
    });
  });
});

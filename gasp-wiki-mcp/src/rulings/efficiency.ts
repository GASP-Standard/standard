/**
 * Rulings under the topics 'Acquisition cost and payback' and 'Margin and efficiency'.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const CAC: PageRef = { metric: ['Core', 'cac-customer-acquisition-cost'] };
const LTV: PageRef = { metric: ['Core', 'ltv-customer-lifetime-value'] };
const LTV_CAC: PageRef = { metric: ['Core', 'ltvcac-ratio'] };
const PAYBACK: PageRef = { metric: ['Core', 'cac-payback-period'] };
const GROSS_MARGIN: PageRef = { metric: ['Core', 'gross-margin'] };
const RULE_OF_40: PageRef = { metric: ['Core', 'rule-of-40'] };
const EBITDA_MARGIN: PageRef = { metric: ['Finance', 'ebitda-margin'] };
const FCF_MARGIN: PageRef = { metric: ['Finance', 'free-cash-flow-margin'] };
const BURN_RATE: PageRef = { metric: ['Finance', 'cash-burn-rate'] };
const RUNWAY: PageRef = { metric: ['Finance', 'cash-runway'] };
const MAGIC_NUMBER: PageRef = { metric: ['Finance', 'magic-number'] };
const BURN_MULTIPLE: PageRef = { metric: ['Finance', 'burn-multiple'] };
const REVENUE_GAAP: PageRef = { metric: ['Finance', 'revenue-gaap'] };
const COGS: PageRef = { definition: 'cogs-cost-of-goods-sold' };

// The sentences of the CAC entry, quoted by several rulings.
const ALLOCATION = 'Allocation: If a salesperson splits time between new and existing customers (e.g., 70/30), allocate only the acquisition portion (70%) to CAC.';
const CAC_O = 'CAC-O includes all costs to make a customer productive: go-to-market spend plus implementation and onboarding.';
const CAC_M = 'CAC-M includes only go-to-market costs: sales and marketing spend.';
const GM_FORMULA = 'Gross Margin = (Revenue (GAAP) - COGS) / Revenue (GAAP) × 100';

export const EFFICIENCY: Ruling[] = [
  {
    slug: 'does-cac-include-salaries',
    topic: 'Acquisition cost and payback',
    question: 'Does CAC include salaries?',
    alsoAsked: ['Should sales salaries be included in CAC?', 'Does customer acquisition cost include commissions?', 'Are marketing salaries part of CAC?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts sales and marketing salaries in Customer Acquisition Cost (CAC), with only the share of sales time spent winning new customers.',
    rule: [
      {
        file: 'metrics/core.md',
        page: CAC,
        sentences: ['Sales salaries and commissions (for new customer acquisition)', 'Marketing salaries', ALLOCATION],
      },
      { file: 'metrics/core.md', page: CAC, sentences: ["Excluding salaries (they're a real cost)"], label: 'Common mistakes' },
    ],
    related: ['does-cac-include-expansion-costs', 'does-cac-include-customer-success-costs'],
    pages: [CAC],
  },
  {
    slug: 'does-cac-include-customer-success-costs',
    topic: 'Acquisition cost and payback',
    question: 'Does CAC include customer success costs?',
    alsoAsked: ['Should customer success be included in customer acquisition cost?', 'Are account retention costs part of CAC?'],
    word: 'No',
    answer: 'No. The GASP Standard leaves Customer Success costs out of Customer Acquisition Cost (CAC) because they serve retention rather than acquisition.',
    rule: [
      { file: 'metrics/core.md', page: CAC, sentences: ['Customer Success costs (retention, not acquisition)'] },
      { file: 'metrics/core.md', page: CAC, sentences: ['Including Customer Success costs'], label: 'Common mistakes' },
    ],
    related: ['does-cac-include-onboarding-costs', 'does-cac-include-expansion-costs'],
    pages: [CAC],
  },
  {
    slug: 'does-cac-include-onboarding-costs',
    topic: 'Acquisition cost and payback',
    question: 'Does CAC include onboarding costs?',
    alsoAsked: ['Does CAC include implementation costs?', 'What is fully loaded CAC?', 'What is the difference between fully loaded CAC and GTM CAC?'],
    word: 'In part',
    answer: 'In part. The GASP Standard adds implementation and onboarding to the fully loaded form of Customer Acquisition Cost (CAC) and keeps them out of the market form.',
    rule: [
      {
        file: 'metrics/core.md',
        page: CAC,
        sentences: [
          CAC_O,
          CAC_M,
          'This matches the investor-comparable CAC used by KeyBanc, Benchmarkit and public SaaS benchmarks.',
          'CAC-O = CAC-M + Implementation_Cost_per_Customer + Onboarding_Cost_per_Customer',
        ],
      },
    ],
    related: ['does-cac-include-customer-success-costs', 'is-cac-payback-calculated-on-gross-margin'],
    pages: [CAC, PAYBACK],
  },
  {
    slug: 'does-cac-include-expansion-costs',
    topic: 'Acquisition cost and payback',
    question: 'Does CAC include the cost of expanding existing customers?',
    alsoAsked: ['Should upsell costs be included in CAC?', 'Are expansion sales costs part of customer acquisition cost?'],
    word: 'No',
    answer: 'No. The GASP Standard leaves the cost of expanding existing customers out of Customer Acquisition Cost (CAC) and allocates only acquisition time to it.',
    rule: [{ file: 'metrics/core.md', page: CAC, sentences: ['Costs for existing customer expansion', ALLOCATION] }],
    related: ['does-cac-include-salaries', 'does-cac-include-customer-success-costs'],
    pages: [CAC],
  },
  {
    slug: 'is-cac-payback-calculated-on-gross-margin',
    topic: 'Acquisition cost and payback',
    question: 'Is CAC payback calculated on gross margin?',
    alsoAsked: ['Should CAC payback use revenue or gross margin?', 'How is the CAC payback period calculated?', 'Is CAC payback gross margin adjusted?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard recovers Customer Acquisition Cost (CAC) from the gross margin each account returns a month, rather than from its revenue.',
    rule: [
      {
        file: 'metrics/core.md',
        page: PAYBACK,
        sentences: ['CAC Payback = CAC / (ARPA × Gross Margin)', 'Why gross margin: payback is measured on the margin each month returns.', 'On revenue alone it reads shorter than it is.'],
      },
    ],
    related: ['does-ltv-use-gross-margin', 'does-cac-include-onboarding-costs'],
    pages: [PAYBACK, CAC, GROSS_MARGIN],
  },
  {
    slug: 'does-ltv-use-gross-margin',
    topic: 'Acquisition cost and payback',
    question: 'Does LTV use gross margin?',
    alsoAsked: ['Is LTV based on revenue or gross profit?', 'Should customer lifetime value use contribution margin?', 'Is LTV calculated on revenue?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard multiplies revenue per account by Gross Margin in Customer Lifetime Value (LTV). Its operating form uses contribution margin.',
    rule: [
      {
        file: 'metrics/core.md',
        page: LTV,
        sentences: [
          'LTV = (ARPA × Gross Margin) / Revenue Churn Rate',
          'Why gross margin: LTV counts what a customer leaves after delivery costs, so revenue is multiplied by gross margin.',
          'LTV-O uses contribution margin: revenue minus every variable cost, including implementation, onboarding, support and customer success.',
        ],
      },
      { file: 'definitions.md', page: { definition: 'ltv-customer-lifetime-value' }, sentences: ['Total profit expected from a customer over their lifetime. Calculated with gross margin.'] },
    ],
    related: ['is-cac-payback-calculated-on-gross-margin', 'does-the-3-to-1-ltv-cac-benchmark-use-fully-loaded-cac'],
    pages: [LTV, GROSS_MARGIN],
  },
  {
    slug: 'does-the-3-to-1-ltv-cac-benchmark-use-fully-loaded-cac',
    topic: 'Acquisition cost and payback',
    question: 'Does the 3:1 LTV:CAC benchmark use fully loaded CAC?',
    alsoAsked: ['Which LTV:CAC ratio do investors benchmark?', 'Is the 3:1 LTV to CAC ratio on gross margin or contribution margin?'],
    word: 'No',
    answer: 'No. The GASP Standard sets the 3:1 benchmark on Customer Lifetime Value (LTV) at gross margin over Customer Acquisition Cost (CAC) from sales and marketing.',
    rule: [
      {
        file: 'metrics/core.md',
        page: LTV_CAC,
        sentences: [
          'LTV:CAC-M divides Gross Margin LTV by GTM CAC. This is the ratio investors benchmark and the form the 3:1 threshold above assumes.',
          'Report LTV:CAC-M for comparability and manage to LTV:CAC-O.',
        ],
      },
      { file: 'metrics/core.md', page: CAC, sentences: [CAC_M] },
    ],
    related: ['does-ltv-use-gross-margin', 'does-cac-include-onboarding-costs'],
    pages: [LTV_CAC, LTV, CAC],
  },
  {
    slug: 'does-gross-margin-include-customer-support-costs',
    topic: 'Margin and efficiency',
    question: 'Does gross margin include customer support costs?',
    alsoAsked: ['Does gross margin include customer success costs?', 'Are customer support costs part of COGS in SaaS?', 'Is customer success in cost of goods sold?'],
    word: 'No',
    answer: 'No. The GASP Standard keeps customer support and customer success outside COGS in Gross Margin and subtracts them in contribution margin, its operating form.',
    rule: [
      {
        file: 'metrics/core.md',
        page: GROSS_MARGIN,
        sentences: [
          'Customer Support and Customer Success teams (cost_function = support, success_engineering). These are subtracted in the Operating Form below, not in COGS.',
          'Companies that allocate Support and CS to COGS in their financial statements should report that figure as GM-O (contribution margin), which is where those costs belong in GASP.',
        ],
      },
      { file: 'definitions.md', page: COGS, sentences: ['Support and success cost: Outside COGS in Gross Margin. Contribution margin, the Operating form of Gross Margin (GM-O), subtracts it'] },
    ],
    related: ['does-gross-margin-include-hosting-costs', 'is-gross-margin-calculated-on-arr'],
    pages: [GROSS_MARGIN, COGS],
  },
  {
    slug: 'does-gross-margin-include-hosting-costs',
    topic: 'Margin and efficiency',
    question: 'Does gross margin include hosting costs?',
    alsoAsked: ['Are AWS costs part of COGS?', 'Are payment processing fees included in SaaS COGS?', 'What goes into COGS for a SaaS company?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts hosting, infrastructure and payment processing fees in COGS, the costs Gross Margin subtracts from revenue.',
    rule: [
      {
        file: 'metrics/core.md',
        page: GROSS_MARGIN,
        sentences: [
          GM_FORMULA,
          'Hosting/infrastructure costs (AWS, Azure, etc.)',
          'Payment processing fees',
          'COGS Test: "Can customers still access and use the application if I don\'t pay this expense?" If no, include in COGS.',
        ],
      },
    ],
    related: ['does-gross-margin-include-customer-support-costs', 'is-gross-margin-calculated-on-arr'],
    pages: [GROSS_MARGIN, COGS],
  },
  {
    slug: 'is-gross-margin-calculated-on-arr',
    topic: 'Margin and efficiency',
    question: 'Is gross margin calculated on ARR?',
    alsoAsked: ['Should SaaS gross margin use recognised revenue or ARR?', 'Is gross margin based on MRR?'],
    word: 'No',
    answer: 'No. The GASP Standard calculates Gross Margin on GAAP-recognised revenue, the financial statement figure, in place of Annual Recurring Revenue (ARR).',
    rule: [
      {
        file: 'metrics/core.md',
        page: GROSS_MARGIN,
        sentences: [GM_FORMULA, 'Use GAAP-recognised revenue, not MRR/ARR.', 'Gross Margin is a financial statement metric.'],
      },
    ],
    related: ['does-gross-margin-include-hosting-costs', 'is-arr-the-same-as-run-rate'],
    pages: [GROSS_MARGIN, REVENUE_GAAP],
  },
  {
    slug: 'does-the-rule-of-40-use-ebitda-margin',
    topic: 'Margin and efficiency',
    question: 'Does the Rule of 40 use EBITDA margin?',
    alsoAsked: ['Can the Rule of 40 use free cash flow margin?', 'Which profit margin goes into the Rule of 40?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard adds EBITDA margin to growth in the Rule of 40. Free cash flow margin is an acceptable alternative when it is disclosed.',
    rule: [
      {
        file: 'metrics/core.md',
        page: RULE_OF_40,
        sentences: ['Rule of 40 = ARR Growth Rate (YoY %) + EBITDA Margin (%)', 'EBITDA is the most common choice; FCF margin is an acceptable alternative but must be disclosed.'],
      },
    ],
    related: ['is-the-rule-of-40-calculated-on-revenue-growth'],
    pages: [RULE_OF_40, EBITDA_MARGIN, FCF_MARGIN],
  },
  {
    slug: 'is-the-rule-of-40-calculated-on-revenue-growth',
    topic: 'Margin and efficiency',
    question: 'Is the Rule of 40 calculated on revenue growth?',
    alsoAsked: ['Does the Rule of 40 use ARR growth or revenue growth?', 'Which growth rate goes into the Rule of 40?'],
    word: 'No',
    answer: 'No. The GASP Standard takes year-over-year growth in Annual Recurring Revenue (ARR) for the Rule of 40, in place of GAAP revenue growth.',
    rule: [
      {
        file: 'metrics/core.md',
        page: RULE_OF_40,
        sentences: [
          'Rule of 40 = ARR Growth Rate (YoY %) + EBITDA Margin (%)',
          'Use ARR (not MRR or GAAP revenue) for consistency with SaaS valuation standards.',
        ],
      },
    ],
    related: ['does-the-rule-of-40-use-ebitda-margin', 'is-gross-margin-calculated-on-arr'],
    pages: [RULE_OF_40],
  },
  {
    slug: 'does-the-burn-multiple-use-net-burn',
    topic: 'Margin and efficiency',
    question: 'Does the burn multiple use net burn?',
    alsoAsked: ['Is the burn multiple calculated on gross burn?', 'How is the burn multiple calculated?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard divides net burn by net new Annual Recurring Revenue (ARR) to give the Burn Multiple, the cash burned per dollar of new ARR.',
    rule: [
      { file: 'metrics/finance.md', page: BURN_MULTIPLE, sentences: ['Net burn divided by net new ARR.', 'Burn Multiple = Net burn / Net new ARR'] },
      { file: 'metrics/finance.md', page: BURN_RATE, sentences: ['Net cash consumed per month.'] },
    ],
    related: ['is-runway-calculated-on-net-burn', 'is-the-magic-number-calculated-on-arr'],
    pages: [BURN_MULTIPLE, BURN_RATE],
  },
  {
    slug: 'is-runway-calculated-on-net-burn',
    topic: 'Margin and efficiency',
    question: 'Is runway calculated on net burn?',
    alsoAsked: ['Is cash runway based on gross burn or net burn?', 'How is cash runway calculated?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard divides current cash by the monthly burn rate, the net cash consumed per month, to give Cash Runway in months.',
    rule: [
      { file: 'metrics/finance.md', page: RUNWAY, sentences: ['Runway = Current cash / Monthly burn rate'] },
      {
        file: 'metrics/finance.md',
        page: BURN_RATE,
        sentences: ['Net cash consumed per month.', 'Burn Rate = (Cash at start of period - Cash at end of period) / Months in period'],
      },
    ],
    related: ['does-the-burn-multiple-use-net-burn'],
    pages: [RUNWAY, BURN_RATE],
  },
  {
    slug: 'is-the-magic-number-calculated-on-arr',
    topic: 'Margin and efficiency',
    question: 'Is the Magic Number calculated on ARR?',
    alsoAsked: ['Does the SaaS Magic Number use ARR or revenue?', 'How is the SaaS Magic Number calculated?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard divides the quarter-on-quarter growth in Annual Recurring Revenue (ARR) by the prior quarter\'s sales and marketing spend.',
    rule: [
      { file: 'metrics/finance.md', page: MAGIC_NUMBER, sentences: ['Magic Number = (QoQ ARR growth) / (Prior quarter S&M spend)'] },
      { file: 'definitions.md', page: { definition: 'magic-number' }, sentences: ['Sales efficiency metric: QoQ ARR growth divided by prior quarter S&M spend.'] },
    ],
    related: ['does-the-burn-multiple-use-net-burn', 'is-the-rule-of-40-calculated-on-revenue-growth'],
    pages: [MAGIC_NUMBER],
  },
];

/**
 * Rulings under the topics 'Bookings, billings and revenue' and 'Contract value'.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const MRR: PageRef = { metric: ['Core', 'mrr-monthly-recurring-revenue'] };
const ARR: PageRef = { metric: ['Core', 'arr-annual-recurring-revenue'] };
const REVENUE: PageRef = { metric: ['Finance', 'revenue-gaap'] };
const BOOKINGS_PAGE: PageRef = { metric: ['Finance', 'bookings'] };
const BILLINGS: PageRef = { metric: ['Finance', 'billings'] };
const CARR: PageRef = { metric: ['Finance', 'carr-contracted-annual-recurring-revenue'] };
const FIXED_TERM: PageRef = { metric: ['Finance', 'fixed-term-revenue'] };
const DEFERRED: PageRef = { metric: ['Finance', 'deferred-revenue'] };
const DEFERRED_BALANCE: PageRef = { metric: ['RevOps', 'deferred-revenue-balance'] };
const CONSUMPTION: PageRef = { metric: ['Finance', 'consumption-revenue'] };
const PREPAID_BALANCE: PageRef = { metric: ['Finance', 'prepaid-credit-balance'] };
const ACV: PageRef = { metric: ['Sales', 'acv-annual-contract-value'] };
const DEAL_SIZE: PageRef = { metric: ['Sales', 'average-deal-size'] };
const TCV: PageRef = { definition: 'tcv-total-contract-value' };
const FIXED_TERM_TERM: PageRef = { definition: 'fixed-term-revenue' };

const BOOKINGS_FORMULA = 'Bookings = Sum of total contract value for deals signed in period';
const BOOKINGS_NOT_CARR = 'Reporting Bookings as CARR: Bookings carry total contract value, every year of a multi-year agreement and services';
const REVENUE_APART = 'Different from bookings or billings. Revenue is recognised as service is delivered.';
const ANNUAL_TO_MONTHLY = 'MRR contribution = Annual Contract Value / 12';
const ACV_DEFINITION = 'The annualised value of a contract, normalising multi-year deals to a single year.';

export const BOOKINGS: Ruling[] = [
  {
    slug: 'is-arr-the-same-as-revenue',
    topic: 'Bookings, billings and revenue',
    question: 'Is ARR the same as revenue?',
    alsoAsked: ['Is ARR a GAAP metric?', 'What is the difference between ARR and recognised revenue?', 'Should ARR match the revenue on the income statement?'],
    word: 'No',
    answer: 'No. The GASP Standard states the recurring revenue in place on one day as Annual Recurring Revenue (ARR), apart from revenue recognised under ASC 606.',
    rule: [
      { file: 'metrics/core.md', page: ARR, sentences: ['The annualised value of recurring revenue. ARR states the recurring revenue in place on one day as a yearly figure.'] },
      { file: 'metrics/core.md', page: MRR, sentences: ['MRR is a business insights metric, not a GAAP/FASB accounting term. It is representative of, but not identical to, recognised revenue.'] },
      { file: 'metrics/finance.md', page: REVENUE, sentences: ['Revenue = Recognised revenue in period (per ASC 606)', REVENUE_APART] },
    ],
    related: ['is-arr-the-same-as-run-rate', 'are-billings-the-same-as-revenue', 'are-bookings-the-same-as-arr'],
    pages: [ARR, MRR, REVENUE],
  },
  {
    slug: 'are-bookings-the-same-as-arr',
    topic: 'Bookings, billings and revenue',
    question: 'Are bookings the same as ARR?',
    alsoAsked: ['What is the difference between bookings and ARR?', 'Should bookings be reported as ARR?'],
    word: 'No',
    answer: 'No. Under the GASP Standard Bookings are the total contract value signed in a period, every year and services included, unlike Annual Recurring Revenue (ARR).',
    rule: [
      {
        file: 'metrics/finance.md',
        page: BOOKINGS_PAGE,
        sentences: ['Total contract value signed in a period.', BOOKINGS_FORMULA],
      },
      { file: 'metrics/finance.md', page: CARR, sentences: [BOOKINGS_NOT_CARR], label: 'Common mistakes' },
      {
        file: 'metrics/finance.md',
        page: FIXED_TERM,
        sentences: ['MRR and Annual Recurring Revenue (ARR) show nothing for it, Bookings show $30,000 in the month it is signed and nothing is churn when the six months end.'],
      },
    ],
    related: ['does-a-multi-year-contract-count-in-arr-at-its-total-value', 'is-carr-the-same-as-arr', 'does-tcv-include-one-time-fees-and-services'],
    pages: [BOOKINGS_PAGE, ARR, CARR],
  },
  {
    slug: 'are-billings-the-same-as-revenue',
    topic: 'Bookings, billings and revenue',
    question: 'Are billings the same as revenue?',
    alsoAsked: ['What is the difference between billings and revenue?', 'Is invoiced revenue the same as recognised revenue?'],
    word: 'No',
    answer: 'No. The GASP Standard counts as Billings the amounts invoiced in a period and as revenue what is recognised as the service is delivered.',
    rule: [
      { file: 'metrics/finance.md', page: BILLINGS, sentences: ['Amounts invoiced in a period.', 'Billings = Total invoiced amount in period'] },
      { file: 'metrics/finance.md', page: REVENUE, sentences: [REVENUE_APART] },
      { file: 'metrics/finance.md', page: DEFERRED, sentences: ['deferred revenue is a balance, cumulative billings to date minus cumulative revenue recognised to date.'] },
    ],
    related: ['is-deferred-revenue-created-when-cash-is-received', 'is-arr-the-same-as-revenue'],
    pages: [BILLINGS, REVENUE, DEFERRED],
  },
  {
    slug: 'is-deferred-revenue-created-when-cash-is-received',
    topic: 'Bookings, billings and revenue',
    question: 'Is deferred revenue created when cash is received?',
    alsoAsked: ['Does deferred revenue depend on payment?', 'Is deferred revenue billed or collected revenue?'],
    word: 'No',
    answer: 'No. The GASP Standard defines deferred revenue as cumulative billings less cumulative revenue recognised, so it arises on billing and not on cash receipt.',
    rule: [
      {
        file: 'metrics/finance.md',
        page: DEFERRED,
        sentences: ['deferred revenue is a balance, cumulative billings to date minus cumulative revenue recognised to date. It arises on billing, not on cash receipt.'],
      },
    ],
    related: ['are-billings-the-same-as-revenue'],
    pages: [DEFERRED, DEFERRED_BALANCE, BILLINGS],
  },
  {
    slug: 'is-a-credit-pack-revenue-when-it-is-sold',
    topic: 'Bookings, billings and revenue',
    question: 'Is a credit pack revenue when it is sold?',
    alsoAsked: ['When are prepaid credits recognised as revenue?', 'Are unused prepaid credits revenue?', 'Is revenue from AI credits recognised on purchase or on usage?'],
    word: 'No',
    answer: 'No. Under the GASP Standard a credit pack is a prepayment when it is sold and becomes Consumption Revenue as the credits are used.',
    rule: [
      {
        file: 'metrics/finance.md',
        page: PREPAID_BALANCE,
        sentences: ['A prepayment is a contract liability when it is received and becomes revenue as the service is consumed (ASC 606-10-55-46, IFRS 15.B44).'],
      },
      {
        file: 'metrics/finance.md',
        page: CONSUMPTION,
        sentences: ['The payment is a purchase event on the ledger and stays out of MRR and ARR.', 'Each dollar drawn from the pack is Consumption Revenue with basis top_up.'],
      },
    ],
    related: ['do-prepaid-credits-count-as-arr', 'is-deferred-revenue-created-when-cash-is-received', 'are-billings-the-same-as-revenue'],
    pages: [CONSUMPTION, PREPAID_BALANCE, BILLINGS],
  },
  {
    slug: 'does-an-annual-prepayment-count-in-mrr-when-paid',
    topic: 'Bookings, billings and revenue',
    question: 'Does an annual prepayment count in MRR in the month it is paid?',
    alsoAsked: ['How is an annual contract converted to MRR?', 'Does an annual upfront payment spike MRR?', 'Is ARR the cash a customer pays upfront?'],
    word: 'No',
    answer: 'No. Under the GASP Standard an annual contract counts in Monthly Recurring Revenue (MRR) at its Annual Contract Value (ACV) divided by 12.',
    rule: [
      { file: 'metrics/core.md', page: MRR, sentences: [ANNUAL_TO_MONTHLY] },
      { file: 'metrics/core.md', page: MRR, sentences: ['Not normalising annual contracts to monthly'], label: 'Common mistakes' },
      { file: 'metrics/core.md', page: ARR, sentences: ['Treating ARR as cash (it measures recurring revenue at a point in time, not collected revenue)'], label: 'Common mistakes' },
    ],
    related: ['is-arr-calculated-as-mrr-times-12', 'does-a-multi-year-contract-count-in-arr-at-its-total-value'],
    pages: [MRR, ARR, ACV],
  },
  {
    slug: 'is-mrr-calculated-at-list-price',
    topic: 'Bookings, billings and revenue',
    question: 'Is MRR calculated at list price?',
    alsoAsked: ['Does a discount reduce MRR?', 'Should MRR use the discounted price?'],
    word: 'No',
    answer: 'No. The GASP Standard counts a discounted subscription in Monthly Recurring Revenue (MRR) at the discounted amount rather than the list price.',
    rule: [{ file: 'metrics/core.md', page: MRR, sentences: ['Discounts (use discounted amount, not list price)'] }],
    related: ['does-a-temporary-discount-change-nrr', 'does-nrr-include-price-increases'],
    pages: [MRR, ARR],
  },
  {
    slug: 'is-acv-the-same-as-arr',
    topic: 'Contract value',
    question: 'Is ACV the same as ARR?',
    alsoAsked: ['What is the difference between ACV and ARR?', 'Can ACV be reported as ARR?'],
    word: 'No',
    answer: "No. The GASP Standard defines Annual Contract Value (ACV) as one contract's yearly value and Annual Recurring Revenue (ARR) as all recurring revenue on one day.",
    rule: [
      {
        file: 'metrics/sales.md',
        page: ACV,
        sentences: [ACV_DEFINITION, 'ACV = Value of a single contract, annualised', 'ARR = Total recurring revenue across all customers at a point in time'],
      },
      { file: 'metrics/core.md', page: ARR, sentences: ['ARR states the recurring revenue in place on one day as a yearly figure.'] },
    ],
    related: ['does-acv-include-one-time-fees', 'is-arr-calculated-as-mrr-times-12'],
    pages: [ACV, ARR],
  },
  {
    slug: 'does-acv-include-one-time-fees',
    topic: 'Contract value',
    question: 'Does ACV include one-time fees?',
    alsoAsked: ['Are setup fees included in ACV?', 'Does annual contract value include implementation fees?'],
    word: 'No',
    answer: 'No. The GASP Standard takes one-time fees such as setup, implementation and training out of Annual Contract Value (ACV) before annualising the contract.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: ACV,
        sentences: ['ACV = (Total Contract Value - One-time fees) / Contract term in years', 'Excludes: One-time fees (setup, implementation, training).'],
      },
    ],
    related: ['does-tcv-include-one-time-fees-and-services', 'do-setup-fees-and-services-count-as-arr', 'is-acv-the-same-as-arr'],
    pages: [ACV],
  },
  {
    slug: 'does-tcv-include-one-time-fees-and-services',
    topic: 'Contract value',
    question: 'Does TCV include one-time fees and services?',
    alsoAsked: ['Does total contract value include professional services?', 'Is total contract value recurring revenue only?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts in Total Contract Value (TCV) every year of a multi-year agreement, with its one-time fees and services.',
    rule: [
      {
        file: 'definitions.md',
        page: TCV,
        sentences: [
          'The full value of a contract over its whole term: every year of a multi-year agreement, with one-time fees and services.',
          'ACV (recurring value only, for one year), Bookings (the TCV signed in a period)',
        ],
      },
    ],
    related: ['does-acv-include-one-time-fees', 'are-bookings-the-same-as-arr'],
    pages: [TCV, ACV, BOOKINGS_PAGE, DEAL_SIZE],
  },
  {
    slug: 'does-a-multi-year-contract-count-in-arr-at-its-total-value',
    topic: 'Contract value',
    question: 'Does a multi-year contract count in ARR at its total value?',
    alsoAsked: ['How is ARR calculated for a 3-year contract?', 'Does a 3-year deal add three years to ARR?'],
    word: 'No',
    answer: 'No. Under the GASP Standard a multi-year contract adds one year of its recurring value to Annual Recurring Revenue (ARR), its total value going to Bookings.',
    rule: [
      { file: 'metrics/sales.md', page: ACV, sentences: [ACV_DEFINITION, 'A 3-year contract worth $150K (excluding setup fees) = $50K ACV.'] },
      { file: 'metrics/core.md', page: MRR, sentences: [ANNUAL_TO_MONTHLY] },
      { file: 'metrics/core.md', page: ARR, sentences: ['ARR = MRR × 12'] },
      { file: 'metrics/finance.md', page: BOOKINGS_PAGE, sentences: [BOOKINGS_FORMULA] },
    ],
    related: ['does-a-ramp-deal-count-at-its-average-price', 'are-bookings-the-same-as-arr', 'is-acv-the-same-as-arr'],
    pages: [ARR, ACV, BOOKINGS_PAGE],
  },
  {
    slug: 'does-a-short-contract-with-no-renewal-have-an-acv',
    topic: 'Contract value',
    question: 'Does a short contract with no renewal have an ACV?',
    alsoAsked: ['Does a 6-month contract with no renewal count in bookings?', 'What is the ACV of a fixed-term contract?'],
    word: 'No',
    answer: 'No. Under the GASP Standard a contract under 12 months with no renewal carries no Annual Contract Value (ACV) and counts in Bookings at its total value.',
    rule: [
      { file: 'metrics/sales.md', page: ACV, sentences: ['A fixed-term contract, one under 12 months with no renewal, carries no ACV: its value is in TCV and Bookings alone.'] },
      { file: 'definitions.md', page: FIXED_TERM_TERM, sentences: ['Its contract event carries tcv and no acv, so it counts in Bookings'] },
      { file: 'metrics/finance.md', page: CARR, sentences: ['A fixed-term contract, one under 12 months with no renewal, carries no ACV and adds nothing to CARR.'] },
    ],
    related: ['is-a-6-month-contract-arr', 'does-acv-include-one-time-fees'],
    pages: [ACV, FIXED_TERM, BOOKINGS_PAGE],
  },
  {
    slug: 'is-arr-calculated-as-mrr-times-12',
    topic: 'Contract value',
    question: 'Is ARR calculated as MRR times 12?',
    alsoAsked: ['Should ARR be the sum of annual contract values?', 'How is ARR calculated from MRR?'],
    word: 'Yes',
    answer: "Yes. The GASP Standard computes Annual Recurring Revenue (ARR) as Monthly Recurring Revenue (MRR) times 12, the SaaS Metrics Standards Board's formula.",
    rule: [
      {
        file: 'metrics/core.md',
        page: ARR,
        sentences: [
          'ARR itself is computed two ways: MRR × 12 or the sum of annualised contract values.',
          "The GASP Standard uses MRR × 12, the Board's formula, for consistency across business models.",
        ],
      },
      { file: 'metrics/core.md', page: ARR, sentences: ['Calculating from annual contracts directly without normalising (leads to timing mismatches)'], label: 'Common mistakes' },
    ],
    related: ['does-a-monthly-plan-count-as-arr', 'is-acv-the-same-as-arr', 'does-an-annual-prepayment-count-in-mrr-when-paid'],
    pages: [ARR, MRR],
  },
];

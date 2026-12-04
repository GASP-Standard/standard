/**
 * Rulings under the topics 'Billing, collections and revenue recognition'
 * and 'Forecasting, quoting and renewals' (the Pipeline Operations,
 * Quote-to-Order and Renewal Operations sections), drawn from the Revenue
 * Operations file of the standard (metrics/revops.md) and the Finance entries
 * it shares (Bad Debt Rate, Collection Rate).
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const FORECAST_ACCURACY: PageRef = { metric: ['RevOps', 'forecast-accuracy'] };
const COMMIT_ACCURACY: PageRef = { metric: ['RevOps', 'commit-accuracy'] };
const DISCOUNT_RATE: PageRef = { metric: ['RevOps', 'discount-rate'] };
const INVOICE_CYCLE: PageRef = { metric: ['RevOps', 'invoice-cycle-time'] };
const DSO: PageRef = { metric: ['RevOps', 'days-sales-outstanding-dso'] };
const DSO_FINANCE: PageRef = { metric: ['Finance', 'days-sales-outstanding-dso'] };
const CEI: PageRef = { metric: ['RevOps', 'collection-effectiveness-index-cei'] };
const AGING: PageRef = { metric: ['RevOps', 'aging-buckets'] };
const AR_BALANCE: PageRef = { metric: ['RevOps', 'accounts-receivable-balance'] };
const BAD_DEBT_REVOPS: PageRef = { metric: ['RevOps', 'bad-debt-rate'] };
const BAD_DEBT: PageRef = { metric: ['Finance', 'bad-debt-rate'] };
const COLLECTION_RATE: PageRef = { metric: ['Finance', 'collection-rate'] };
const BILLINGS: PageRef = { metric: ['Finance', 'billings'] };
const REVENUE: PageRef = { metric: ['Finance', 'revenue-gaap'] };
const DEFERRED_BALANCE: PageRef = { metric: ['RevOps', 'deferred-revenue-balance'] };
const UNBILLED: PageRef = { metric: ['RevOps', 'unbilled-revenue'] };
const RENEWAL_NOTIFICATION: PageRef = { metric: ['RevOps', 'renewal-notification-rate'] };
const AUTO_RENEWAL: PageRef = { metric: ['RevOps', 'auto-renewal-rate'] };
const QUOTE_CYCLE: PageRef = { metric: ['RevOps', 'quote-cycle-time'] };

const DSO_FORMULA = 'DSO = (Accounts Receivable / Revenue) × Days in period';
const DEFERRED_DEFINITION = 'Revenue billed but not yet recognised. A balance of cumulative billings less cumulative recognised revenue, independent of when cash is received.';
const UNBILLED_DEFINITION = 'Revenue recognised but not yet invoiced.';
const FORECAST_FORMULA = 'Forecast Accuracy = 1 - |Forecasted - Actual| / Actual';
const COMMIT_COHORT =
  'Deals in commit are the deals in the commit forecast category on the first day of the period. Deals closed from commit are those of them won with a close date in the period. A deal that enters commit later in the period is left out, and a committed deal that slips, is lost or stays open counts against the rate.';
const CEI_DEFINITION =
  'The share of collectible receivables actually collected in the period. Billings stand in for credit sales. Current AR is receivables aged 30 days or less.';
const CEI_FORMULA = 'CEI = (Beginning AR + Credit sales - Ending AR) / (Beginning AR + Credit sales - Ending current AR) × 100';

export const REVOPS: Ruling[] = [
  {
    slug: 'is-dso-calculated-on-billings',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is DSO calculated on billings?',
    alsoAsked: ['Does DSO use revenue or billings?', 'What is the denominator of days sales outstanding?', 'Is DSO accounts receivable divided by revenue?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Days Sales Outstanding (DSO) as accounts receivable over revenue, times the days in the period.',
    rule: [
      { file: 'metrics/revops.md', page: DSO, sentences: ['The days of revenue held in accounts receivable at period end, an estimate of how long a sale takes to collect.', DSO_FORMULA] },
      { file: 'metrics/finance.md', page: DSO_FINANCE, sentences: ['See RevOps for the canonical definition: accounts receivable over revenue, times days in the period.'] },
    ],
    related: ['are-billings-the-same-as-revenue', 'is-bad-debt-rate-calculated-on-billings', 'is-cei-the-same-as-collection-rate'],
    pages: [DSO, REVENUE, BILLINGS, { definition: 'dso-days-sales-outstanding' }],
  },
  {
    slug: 'is-bad-debt-rate-calculated-on-billings',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is bad debt rate calculated on billings?',
    alsoAsked: ['What is the denominator of bad debt rate?', 'Is bad debt rate a percentage of revenue or of invoices?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Bad Debt Rate as bad debt expense over GAAP revenue: the share of revenue written off as uncollectable.',
    rule: [
      {
        file: 'metrics/finance.md',
        page: BAD_DEBT,
        sentences: ['Percentage of revenue written off as uncollectable.', 'Bad Debt Rate = Bad debt expense / Revenue × 100'],
      },
      { file: 'metrics/revops.md', page: BAD_DEBT_REVOPS, sentences: ['See Finance for the canonical definition: bad debt expense over GAAP revenue.'] },
    ],
    related: ['is-dso-calculated-on-billings', 'are-billings-the-same-as-revenue', 'does-an-unpaid-customer-count-in-arr'],
    pages: [BAD_DEBT, REVENUE, { definition: 'bad-debt-rate' }],
  },
  {
    slug: 'is-deferred-revenue-the-same-as-unbilled-revenue',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is deferred revenue the same as unbilled revenue?',
    alsoAsked: ['What is the difference between deferred revenue and unbilled revenue?', 'Is unbilled revenue a kind of deferred revenue?'],
    word: 'No',
    answer: 'No. Under the GASP Standard deferred revenue is billed but not yet recognised, while unbilled revenue is recognised but not yet invoiced.',
    rule: [
      { file: 'metrics/revops.md', page: DEFERRED_BALANCE, sentences: [DEFERRED_DEFINITION, 'Deferred Revenue = Cumulative billings - Cumulative recognised revenue'] },
      { file: 'metrics/revops.md', page: UNBILLED, sentences: [UNBILLED_DEFINITION, 'Unbilled Revenue = Recognised revenue - Billed revenue (where recognition > billing)'] },
    ],
    related: ['is-deferred-revenue-created-when-cash-is-received', 'is-unbilled-revenue-part-of-accounts-receivable', 'are-billings-the-same-as-revenue'],
    pages: [DEFERRED_BALANCE, UNBILLED, BILLINGS],
  },
  {
    slug: 'is-deferred-revenue-a-liability',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is deferred revenue a liability?',
    alsoAsked: ['Is deferred revenue an asset or a liability?', 'Why is deferred revenue a liability?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard reads the Deferred Revenue Balance as revenue already billed that the company still owes in service.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: DEFERRED_BALANCE,
        sentences: [DEFERRED_DEFINITION, 'Revenue already billed that the company still owes in service.', 'Future revenue liability'],
      },
    ],
    related: ['is-deferred-revenue-created-when-cash-is-received', 'is-deferred-revenue-the-same-as-unbilled-revenue'],
    pages: [DEFERRED_BALANCE, BILLINGS],
  },
  {
    slug: 'is-unbilled-revenue-part-of-accounts-receivable',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is unbilled revenue part of accounts receivable?',
    alsoAsked: ['Is unbilled revenue the same as accounts receivable?', 'Does the AR balance include unbilled revenue?'],
    word: 'No',
    answer: 'No. Under the GASP Standard the Accounts Receivable Balance sums open invoices, while unbilled revenue is recognised but not yet invoiced.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: AR_BALANCE,
        sentences: [
          'Total amount outstanding on open invoices at period end.',
          'The invoice snapshot at period end, invoices with an outstanding amount above zero.',
        ],
      },
      { file: 'metrics/revops.md', page: UNBILLED, sentences: [UNBILLED_DEFINITION, 'Service already delivered that billing has to catch up on.'] },
    ],
    related: ['is-deferred-revenue-the-same-as-unbilled-revenue', 'is-ar-aging-measured-from-the-due-date'],
    pages: [AR_BALANCE, UNBILLED, AGING],
  },
  {
    slug: 'is-ar-aging-measured-from-the-due-date',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is AR aging measured from the due date?',
    alsoAsked: ['Is accounts receivable aging based on invoice date or due date?', 'When does the age of an invoice start?', 'Does the 90+ day aging bucket start at 90 or 91 days?'],
    word: 'No',
    answer: 'No. The GASP Standard ages receivables from the invoice date to the period end, with inclusive bounds so the 90+ bucket starts at 91 days.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: AGING,
        sentences: [
          'Distribution of receivables by age.',
          'Age is the days from invoice date to the period end. Bounds are inclusive, so the 90+ bucket starts at 91 days.',
        ],
      },
    ],
    related: ['is-unbilled-revenue-part-of-accounts-receivable', 'does-cei-use-billings-as-credit-sales'],
    pages: [AGING, AR_BALANCE],
  },
  {
    slug: 'does-cei-use-billings-as-credit-sales',
    topic: 'Billing, collections and revenue recognition',
    question: 'Does CEI use billings as credit sales?',
    alsoAsked: ['What counts as credit sales in the collection effectiveness index?', 'What is current AR in the CEI formula?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard\'s Collection Effectiveness Index (CEI) puts billings in place of credit sales and counts receivables aged 30 days or less as current.',
    rule: [{ file: 'metrics/revops.md', page: CEI, sentences: [CEI_DEFINITION, CEI_FORMULA] }],
    related: ['is-cei-the-same-as-collection-rate', 'is-ar-aging-measured-from-the-due-date'],
    pages: [CEI, BILLINGS, AGING],
  },
  {
    slug: 'is-cei-the-same-as-collection-rate',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is the collection effectiveness index the same as collection rate?',
    alsoAsked: ['What is the difference between CEI and collection rate?', 'Does collection rate include the opening receivables balance?'],
    word: 'No',
    answer: 'No. Under the GASP Standard the Collection Effectiveness Index (CEI) counts opening receivables, while Collection Rate reads only the invoices of the period.',
    rule: [
      { file: 'metrics/revops.md', page: CEI, sentences: [CEI_DEFINITION, CEI_FORMULA] },
      {
        file: 'metrics/finance.md',
        page: COLLECTION_RATE,
        sentences: ['Percentage of invoiced amounts collected.', 'Collection Rate = Amount of invoices paid / Amount invoiced × 100', 'Both sides read the invoices issued in the period.'],
      },
    ],
    related: ['does-cei-use-billings-as-credit-sales', 'does-a-partial-payment-count-as-collected', 'is-dso-calculated-on-billings'],
    pages: [CEI, COLLECTION_RATE],
  },
  {
    slug: 'does-a-partial-payment-count-as-collected',
    topic: 'Billing, collections and revenue recognition',
    question: 'Does a partially paid invoice count as collected?',
    alsoAsked: ['How does collection rate treat partial payments?', 'Is collection rate measured on cash received or invoices paid?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts an invoice in Collection Rate at its full amount once it carries a payment date, so a partial payment counts as the whole invoice.',
    rule: [
      {
        file: 'metrics/finance.md',
        page: COLLECTION_RATE,
        sentences: [
          'An invoice counts as collected at its full amount once it carries a payment date. The GASP Standard has no payment amount field, so a partial payment counts as the whole invoice and cash received is measured at the invoice level.',
        ],
      },
    ],
    related: ['is-cei-the-same-as-collection-rate', 'does-an-unpaid-customer-count-in-arr'],
    pages: [COLLECTION_RATE, BILLINGS],
  },
  {
    slug: 'is-forecast-accuracy-measured-against-actual-revenue',
    topic: 'Forecasting, quoting and renewals',
    question: 'Is forecast accuracy measured against actual revenue?',
    alsoAsked: ['Is forecast accuracy divided by the forecast or the actual?', 'Does beating the forecast lower forecast accuracy?', 'Does over-forecasting count against forecast accuracy?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard takes one minus the absolute gap between forecast and actual revenue over actual, so a beat lowers Forecast Accuracy as a miss does.',
    rule: [{ file: 'metrics/revops.md', page: FORECAST_ACCURACY, sentences: ['How closely forecasted revenue matched actual revenue.', FORECAST_FORMULA] }],
    related: ['does-commit-accuracy-include-deals-added-mid-period', 'is-pipeline-coverage-based-on-weighted-pipeline'],
    pages: [FORECAST_ACCURACY, COMMIT_ACCURACY],
  },
  {
    slug: 'does-commit-accuracy-include-deals-added-mid-period',
    topic: 'Forecasting, quoting and renewals',
    question: 'Does commit accuracy include deals added to commit during the quarter?',
    alsoAsked: ['When is the commit forecast for commit accuracy taken?', 'Do deals pulled into commit late count in commit accuracy?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Commit Accuracy on the deals in the commit forecast category on the first day of the period, so later entries stay out.',
    rule: [{ file: 'metrics/revops.md', page: COMMIT_ACCURACY, sentences: ['Percentage of committed deals that close.', COMMIT_COHORT] }],
    related: ['does-a-slipped-deal-count-against-commit-accuracy', 'is-forecast-accuracy-measured-against-actual-revenue'],
    pages: [COMMIT_ACCURACY, FORECAST_ACCURACY],
  },
  {
    slug: 'does-a-slipped-deal-count-against-commit-accuracy',
    topic: 'Forecasting, quoting and renewals',
    question: 'Does a slipped deal count against commit accuracy?',
    alsoAsked: ['Does a committed deal that pushes to next quarter lower commit accuracy?', 'Does a committed deal that stays open count as a miss?'],
    word: 'Yes',
    answer: 'Yes. Under the GASP Standard a committed deal that slips, is lost or stays open counts against Commit Accuracy, which counts only deals won in the period.',
    rule: [{ file: 'metrics/revops.md', page: COMMIT_ACCURACY, sentences: ['Commit Accuracy = Deals closed from commit / Deals in commit × 100', COMMIT_COHORT] }],
    related: ['does-commit-accuracy-include-deals-added-mid-period', 'does-win-rate-include-open-deals'],
    pages: [COMMIT_ACCURACY],
  },
  {
    slug: 'is-discount-rate-an-average-of-deal-discounts',
    topic: 'Forecasting, quoting and renewals',
    question: 'Is discount rate an average of each deal\'s discount?',
    alsoAsked: ['Is average discount weighted by deal size?', 'How is discount rate calculated across quotes?'],
    word: 'No',
    answer: 'No. The GASP Standard weights Discount Rate by list price across the quotes sent in the period, so a large quote counts for more than a small one.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: DISCOUNT_RATE,
        sentences: ['Discount off list price across quotes sent in the period, weighted by list price.'],
      },
    ],
    related: ['is-mrr-calculated-at-list-price', 'is-quote-cycle-time-an-average'],
    pages: [DISCOUNT_RATE],
  },
  {
    slug: 'does-renewal-notification-rate-include-lapsed-contracts',
    topic: 'Forecasting, quoting and renewals',
    question: 'Does renewal notification rate include contracts that lapsed?',
    alsoAsked: ['Which contracts are in the renewal notification rate denominator?', 'Do churned contracts count in renewal notification rate?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard\'s Renewal Notification Rate counts every contract whose term ends in the period, renewed or lapsed, as notice comes first.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: RENEWAL_NOTIFICATION,
        sentences: [
          'Percentage of renewals where customer was notified on time.',
          'Total renewals are the contracts whose term ends in the period, renewed or lapsed, since notice is due before the outcome is known.',
        ],
      },
    ],
    related: ['does-auto-renewal-rate-include-contracts-that-lapsed', 'is-renewal-rate-the-same-as-retention-rate'],
    pages: [RENEWAL_NOTIFICATION, AUTO_RENEWAL, { definition: 'renewal-rate' }],
  },
  {
    slug: 'does-auto-renewal-rate-include-contracts-that-lapsed',
    topic: 'Forecasting, quoting and renewals',
    question: 'Does auto-renewal rate include contracts that did not renew?',
    alsoAsked: ['What is the denominator of auto-renewal rate?', 'Is auto-renewal rate measured against all expiring contracts?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Auto-Renewal Rate against the contracts ending in the period that renewed, so lapsed contracts stay out.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: AUTO_RENEWAL,
        sentences: ['Auto-Renewal Rate = Auto-renewed contracts / Total renewals × 100', 'Total renewals are the contracts ending in the period that renewed.'],
      },
    ],
    related: ['does-renewal-notification-rate-include-lapsed-contracts', 'is-renewal-rate-the-same-as-retention-rate'],
    pages: [AUTO_RENEWAL, RENEWAL_NOTIFICATION],
  },
  {
    slug: 'is-invoice-cycle-time-measured-in-business-days',
    topic: 'Billing, collections and revenue recognition',
    question: 'Is invoice cycle time measured in business days?',
    alsoAsked: ['Does invoice cycle time count weekends?', 'How long should it take to send an invoice?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Invoice Cycle Time in calendar days, the median from billing trigger to invoice sent, with a target under 7 days.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: INVOICE_CYCLE,
        sentences: [
          'Invoice Cycle Time = Median of (Invoice sent - Billing trigger date)',
          'Measured in calendar days. A business-day count reads lower when the interval spans a weekend or holiday, so state which one you report.',
          '<7 calendar days (about 5 business days)',
        ],
      },
    ],
    related: ['is-quote-cycle-time-an-average', 'does-a-partial-payment-count-as-collected'],
    pages: [INVOICE_CYCLE],
  },
  {
    slug: 'is-quote-cycle-time-an-average',
    topic: 'Forecasting, quoting and renewals',
    question: 'Is quote cycle time an average?',
    alsoAsked: ['Does quote cycle time use the mean or the median?', 'When does quote cycle time start?'],
    word: 'No',
    answer: 'No. The GASP Standard reports Quote Cycle Time as the median time from quote request to quote sent, with a target under 24 hours for standard quotes.',
    rule: [
      {
        file: 'metrics/revops.md',
        page: QUOTE_CYCLE,
        sentences: ['Time from quote request to quote delivery.', 'Quote Cycle Time = Median of (Quote sent date - Quote requested date)', '<24 hours for standard quotes'],
      },
    ],
    related: ['is-invoice-cycle-time-measured-in-business-days', 'is-first-response-time-an-average'],
    pages: [QUOTE_CYCLE],
  },
];

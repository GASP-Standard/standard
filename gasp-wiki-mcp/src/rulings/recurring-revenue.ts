/**
 * Rulings of the year-or-renewal test and the names for ARR: the topics
 * 'What counts in ARR', 'When ARR moves', part of 'Retention and customers'
 * and 'ARR, CARR and run rate'. The shape is in ./types.ts and the tests are
 * test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const MRR: PageRef = { metric: ['Core', 'mrr-monthly-recurring-revenue'] };
const ARR: PageRef = { metric: ['Core', 'arr-annual-recurring-revenue'] };
const NRR: PageRef = { metric: ['Core', 'net-revenue-retention-nrr'] };
const GRR: PageRef = { metric: ['Core', 'gross-revenue-retention-grr'] };
const EXPANSION: PageRef = { metric: ['Core', 'expansion-mrr'] };
const CONTRACTION: PageRef = { metric: ['Core', 'contraction-mrr'] };
const CHURNED: PageRef = { metric: ['Core', 'churned-mrr'] };
const TOTAL_CUSTOMERS: PageRef = { metric: ['Core', 'total-customers'] };
const CARR: PageRef = { metric: ['Finance', 'carr-contracted-annual-recurring-revenue'] };
const FIXED_TERM: PageRef = { metric: ['Finance', 'fixed-term-revenue'] };
const CONSUMPTION: PageRef = { metric: ['Finance', 'consumption-revenue'] };
const CONSUMPTION_NRR: PageRef = { metric: ['Finance', 'consumption-net-revenue-retention'] };
const USAGE_RUN_RATE: PageRef = { metric: ['Finance', 'usage-run-rate'] };
const SERVICES: PageRef = { metric: ['Professional Services', 'services-revenue'] };
const RUN_RATE_REVENUE: PageRef = { definition: 'run-rate-revenue' };

// The sentences of the year-or-renewal test, quoted by several rulings.
const TEST = 'A subscription counts in MRR when its contract runs 12 months or more or when a shorter plan renews.';
const RENEWS = 'A contract renews when it carries a renewal provision (it continues unless cancelled, or the customer holds an option to renew) or when it follows an earlier term with no break in access.';
const FIXED = 'Product access sold for under 12 months with neither is fixed-term revenue: it is reported on a line of its own beside MRR, it stays out of MRR and ARR and its end is neither churn nor contraction.';
const CHARGED_ONCE = 'A perpetual licence fee and hardware sold outright are charged once and stay out of MRR and ARR.';

export const RECURRING: Ruling[] = [
  {
    slug: 'is-a-6-month-contract-arr',
    topic: 'What counts in ARR',
    question: 'Is a 6-month contract ARR?',
    alsoAsked: ['Does a 6 month contract count as ARR?', 'Is a contract under 12 months ARR or MRR?', 'Do short-term contracts count in ARR?'],
    word: 'No',
    answer: 'No, unless it renews. The GASP Standard counts a subscription in Annual Recurring Revenue (ARR) when it runs 12 months or more or when a shorter one renews.',
    rule: [
      { file: 'metrics/core.md', page: MRR, sentences: [TEST, RENEWS, FIXED] },
      { file: 'metrics/core.md', page: ARR, sentences: ['Fixed-term revenue stays out: annualising a contract shorter than a year would state it above its total value.'] },
    ],
    engine: { contract: { kind: 'subscription', termMonths: 6, contractValue: 30000 }, reads: 'arr' },
    practices: ['fixedTerm'],
    related: ['do-paid-pilots-count-as-arr', 'does-a-monthly-plan-count-as-arr', 'is-arr-the-same-as-run-rate'],
    pages: [MRR, ARR, FIXED_TERM],
  },
  {
    slug: 'do-paid-pilots-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Do paid pilots count as ARR?',
    alsoAsked: ['Do proofs of concept count as ARR?', 'Is a paid pilot recurring revenue?', 'Should pilot revenue be included in MRR?'],
    word: 'No',
    answer: 'No, unless it runs a year or more or renews. Under the GASP Standard any other pilot is Fixed-Term Revenue, outside Annual Recurring Revenue (ARR).',
    rule: [
      { file: 'metrics/finance.md', page: FIXED_TERM, sentences: ['Recognised revenue from product access sold for under 12 months with no renewal: a six-month project, a paid pilot, a short add-on with no renewal of its own.'] },
      { file: 'metrics/core.md', page: MRR, sentences: [TEST, RENEWS] },
      { file: 'metrics/core.md', page: MRR, sentences: ['Including a short contract that will never renew, such as a six-month project or a paid pilot'], label: 'Common mistakes' },
    ],
    engine: { contract: { kind: 'pilot', termMonths: 3, contractValue: 9000 }, reads: 'arr' },
    practices: ['fixedTerm'],
    related: ['is-a-6-month-contract-arr', 'is-carr-the-same-as-arr'],
    pages: [MRR, ARR, FIXED_TERM],
  },
  {
    slug: 'does-a-monthly-plan-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Does a month-to-month plan count as ARR?',
    alsoAsked: ['Do monthly subscriptions count toward ARR?', 'Is MRR from monthly plans included in ARR?', 'Can a company with monthly plans report ARR?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts a monthly or quarterly plan that renews in Monthly Recurring Revenue (MRR) and in Annual Recurring Revenue (ARR), 12 times MRR.',
    rule: [
      { file: 'metrics/core.md', page: MRR, sentences: [TEST, RENEWS] },
      { file: 'metrics/core.md', page: ARR, sentences: ['The GASP Standard uses MRR × 12, the Board\'s formula, for consistency across business models.'] },
    ],
    engine: { contract: { kind: 'subscription', termMonths: 1, renews: true, monthlyValue: 500 }, reads: 'arr' },
    practices: ['monthly'],
    related: ['is-a-6-month-contract-arr', 'is-churn-counted-when-notice-is-given'],
    pages: [MRR, ARR],
  },
  {
    slug: 'do-setup-fees-and-services-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Do setup fees and professional services count as ARR?',
    alsoAsked: ['Are one-time fees included in ARR?', 'Does ARR include implementation fees?', 'Do recurring professional services count as ARR?'],
    word: 'No',
    answer: 'No. The GASP Standard keeps setup and other one-time fees out of Annual Recurring Revenue (ARR), as it does professional services at any length.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: ['One-time fees (setup, implementation, a perpetual licence fee, hardware sold outright)', 'Professional services at any length, even when the work repeats'],
      },
      { file: 'metrics/core.md', page: ARR, sentences: ['The SaaS Metrics Standards Board holds that ARR "should not include one-time fees or professional services even if they are recurring".'] },
    ],
    engine: {
      deal: {
        lines: [
          { kind: 'subscription', termMonths: 12, renews: true, contractValue: 24000 },
          { kind: 'one_time_fee', contractValue: 5000 },
          { kind: 'professional_services', contractValue: 40000 },
        ],
      },
      reads: [1, 2],
    },
    practices: ['services', 'chargedOnce'],
    related: ['does-a-perpetual-licence-count-as-arr', 'does-hardware-count-as-arr'],
    pages: [MRR, ARR, SERVICES],
  },
  {
    slug: 'does-a-perpetual-licence-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Does a perpetual licence count as ARR?',
    alsoAsked: ['Is perpetual licence revenue ARR?', 'Does maintenance on a perpetual licence count in ARR?', 'Does a term licence count as ARR?'],
    word: 'No',
    answer: 'No. The GASP Standard keeps a perpetual licence fee out of Annual Recurring Revenue (ARR), while maintenance on it counts by its own term and renewal.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'A term licence counts by the same test as a subscription, whether the software runs in the vendor\'s cloud or on the customer\'s premises.',
          CHARGED_ONCE,
          'Maintenance on a perpetual licence counts by its own term and renewal.',
        ],
      },
    ],
    engine: { contract: { kind: 'perpetual_licence', contractValue: 100000 }, reads: 'arr' },
    practices: ['chargedOnce', 'licence'],
    related: ['does-hardware-count-as-arr', 'do-setup-fees-and-services-count-as-arr'],
    pages: [MRR, ARR],
  },
  {
    slug: 'does-hardware-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Does hardware count as ARR?',
    alsoAsked: ['Is hardware revenue included in ARR?', 'Does a device included in a subscription count in ARR?'],
    word: 'No',
    answer: 'No, when sold outright. The GASP Standard keeps it out of Annual Recurring Revenue (ARR), while hardware in a subscription\'s price counts with the subscription.',
    rule: [
      { file: 'metrics/core.md', page: MRR, sentences: [CHARGED_ONCE, 'Hardware that a subscription\'s price includes, with no separate charge, is part of that subscription.'] },
    ],
    engine: { contract: { kind: 'hardware', contractValue: 20000 }, reads: 'arr' },
    practices: ['chargedOnce'],
    related: ['does-a-perpetual-licence-count-as-arr', 'do-setup-fees-and-services-count-as-arr'],
    pages: [MRR, ARR],
  },
  {
    slug: 'do-prepaid-credits-count-as-arr',
    topic: 'What counts in ARR',
    question: 'Do prepaid credits count as ARR?',
    alsoAsked: ['Should prepaid credits count toward ARR when they are invoiced?', 'Is a credit top-up recurring revenue?', 'Do credit packs count in MRR?'],
    word: 'No',
    answer: 'No, when they are bought once. Under the GASP Standard a credit pack or automatic top-up is Consumption Revenue, outside Annual Recurring Revenue (ARR).',
    rule: [
      { file: 'metrics/core.md', page: MRR, sentences: ['A pack of credits bought once and an automatic top-up are usage paid for in advance, reported the same way: each is a purchase with no term and no renewal.'] },
      {
        file: 'metrics/finance.md',
        page: CONSUMPTION,
        sentences: [
          'An automatic top-up, which buys more credit when the balance falls below a threshold, is the same purchase repeated: it fires on usage and carries no date or term, so it is a purchase and never a renewal.',
          'Credits billed on a schedule until the customer cancels are a subscription: the commitment sits in MRR and what is drawn from it has basis committed.',
        ],
      },
    ],
    engine: { contract: { kind: 'credit_pack', contractValue: 2000 }, reads: 'arr' },
    practices: ['onDemand'],
    related: ['is-usage-above-a-commitment-arr', 'is-a-pay-as-you-go-customer-active'],
    pages: [MRR, ARR, CONSUMPTION, USAGE_RUN_RATE],
  },
  {
    slug: 'is-usage-above-a-commitment-arr',
    topic: 'What counts in ARR',
    question: 'Is usage above a commitment ARR?',
    alsoAsked: ['Do overages count as ARR?', 'Does overage count in ARR when it is invoiced?', 'Is usage-based revenue included in ARR?'],
    word: 'No',
    answer: 'No. Under the GASP Standard the commitment counts in Annual Recurring Revenue (ARR) and usage billed above it is Consumption Revenue, invoiced or not.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'Usage no commitment covers is reported as Consumption Revenue.',
          'The commitment itself counts and the usage beyond it stays out, invoiced or not: the SaaS Metrics Standards Board holds that "the revenue associated with usage based pricing that exceeds committed minimums (overages) should not be part of ARR - regardless of the overage being invoiced".',
        ],
      },
      { file: 'metrics/core.md', page: NRR, sentences: ['Usage above a commitment is Consumption Revenue.', 'It has no Revenue_Event and moves NRR in neither direction, as a pack of credits bought once or an automatic top-up moves none.'] },
    ],
    engine: { contract: { kind: 'usage_above_commitment', contractValue: 400 }, reads: 'arr' },
    practices: ['overage'],
    related: ['do-prepaid-credits-count-as-arr', 'is-arr-the-same-as-run-rate'],
    pages: [MRR, ARR, CONSUMPTION, USAGE_RUN_RATE],
  },
  {
    slug: 'does-a-ramp-deal-count-at-its-average-price',
    topic: 'What counts in ARR',
    question: 'Does a ramp deal count in ARR at its average price?',
    alsoAsked: ['How is ARR calculated for a ramp deal?', 'Does a multi-year deal with price steps count at the average or the current step?', 'Is ARR the total contract value divided by the years?'],
    word: 'No',
    answer: 'No. Under the GASP Standard a ramp deal counts in Annual Recurring Revenue (ARR) at 12 times the step in force, never at the average over the term.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'A contract whose price steps up over its term counts each step from the day it takes effect.',
          'MRR holds the current step and ARR is 12 times it, never the average over the term and never a later year\'s price.',
          'Each step up is Expansion MRR on its day and takes the Attribution Taxonomy Layer tag of what changes, as any expansion does: more seats or volume is same_product and a higher price for the same service is pricing_adjustment.',
        ],
      },
    ],
    related: ['does-nrr-include-price-increases', 'is-carr-the-same-as-arr'],
    pages: [MRR, ARR, EXPANSION, CARR],
  },
  {
    slug: 'does-an-unpaid-customer-count-in-arr',
    topic: 'When ARR moves',
    question: 'Does a customer who has not paid still count in ARR?',
    alsoAsked: ['Does a late payment reduce MRR?', 'Is a delinquent subscription churn?', 'When does a customer who stops paying count as churned?'],
    word: 'Yes',
    answer: 'Yes, until the subscription is cancelled or the contract ends. Under the GASP Standard an overdue invoice leaves Annual Recurring Revenue (ARR) where it was.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'A subscription with a payment overdue keeps its MRR and its customer stays a customer while the invoice is collected.',
          'When the subscription is cancelled for non-payment it is Churned MRR and a churned customer on the day the cancellation takes effect and the subscription ends, which can fall after the day the payment was missed.',
          'While the company holds the customer to the term the contract is invoiced and keeps its MRR, whatever has been paid and whenever the customer asked to leave.',
        ],
      },
    ],
    engine: { change: { change: 'late_payment', monthlyValue: 1000 }, reads: 'mrr', stays: true },
    related: ['is-churn-counted-when-notice-is-given', 'does-a-monthly-plan-count-as-arr'],
    pages: [MRR, ARR, CHURNED],
  },
  {
    slug: 'is-churn-counted-when-notice-is-given',
    topic: 'When ARR moves',
    question: 'Is churn counted when the customer gives notice?',
    alsoAsked: ['Is churn counted at cancellation or at the end of the contract?', 'When should churn be recognised?', 'Does a cancellation notice reduce ARR?'],
    word: 'No',
    answer: 'No. The GASP Standard counts churn on the day the contract ends and notice of a later ending moves nothing in Annual Recurring Revenue (ARR) before then.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'Notice of a future ending moves nothing in MRR or ARR until that day.',
          'On that day it is Churned MRR for a customer left with no MRR and Contraction MRR for one who keeps another subscription.',
          'CARR net of known churn takes a cancellation off from the day notice is given.',
        ],
      },
    ],
    engine: { change: { change: 'notice', monthlyValue: 1000 }, reads: 'logo_churn_rate' },
    practices: ['fixedYear'],
    related: ['does-an-unpaid-customer-count-in-arr', 'is-carr-the-same-as-arr'],
    pages: [MRR, CHURNED, CONTRACTION, CARR],
  },
  {
    slug: 'does-nrr-include-price-increases',
    topic: 'Retention and customers',
    question: 'Does NRR include price increases?',
    alsoAsked: ['Do price rises count as expansion in NRR?', 'Is a price increase expansion revenue?', 'Does net revenue retention count pricing changes?'],
    word: 'In part',
    answer: 'In part. Under the GASP Standard a price increase is Expansion MRR, which the Market form of Net Revenue Retention (NRR) counts and the Operating form omits.',
    rule: [
      { file: 'metrics/core.md', page: EXPANSION, sentences: ['Additional MRR from existing customers through upgrades, add-ons, seat increases or price increases.'] },
      {
        file: 'metrics/core.md',
        page: NRR,
        sentences: [
          'It excludes expansion from new modules, new buying centres, reactivation, recontracting and pricing actions.',
          'It counts every expansion plus reactivation of cohort customers and reads no expansion_classification, so an event with no tag counts in it.',
        ],
      },
    ],
    engine: { change: { change: 'price_increase', monthlyValue: 2000, changeMonthly: 100 }, reads: 'nrr' },
    related: ['does-a-temporary-discount-change-nrr', 'does-nrr-include-new-customers', 'does-a-ramp-deal-count-at-its-average-price'],
    pages: [NRR, EXPANSION, ARR],
  },
  {
    slug: 'does-nrr-include-new-customers',
    topic: 'Retention and customers',
    question: 'Does NRR include new customers?',
    alsoAsked: ['Are customers acquired during the year in net revenue retention?', 'Does net dollar retention count new logos?'],
    word: 'No',
    answer: 'No. Under the GASP Standard Net Revenue Retention (NRR) follows the customers active at the start of the period, so customers acquired during it stay out.',
    rule: [
      {
        file: 'metrics/core.md',
        page: NRR,
        sentences: [
          'The GASP Standard gets the same protection by running the formula method over the customers active at period start.',
          'Compare the MRR of a specific group of customers from one year ago to the MRR of those same customers today. New customers acquired during the period are excluded.',
          'Does NOT include: New customer revenue. NRR measures existing customer behaviour only.',
        ],
      },
    ],
    related: ['does-nrr-include-price-increases', 'does-a-temporary-discount-change-nrr', 'is-a-pay-as-you-go-customer-active'],
    pages: [NRR, GRR],
  },
  {
    slug: 'does-a-temporary-discount-change-nrr',
    topic: 'Retention and customers',
    question: 'Does a temporary discount change NRR?',
    alsoAsked: ['Do discounts reduce net revenue retention?', 'Is a discount Contraction MRR?', 'What is Adjusted NRR?'],
    word: 'Yes',
    answer: 'Yes. Under the GASP Standard a discount on a running subscription lowers Net Revenue Retention (NRR) as Contraction MRR. Adjusted NRR omits a temporary one.',
    rule: [
      {
        file: 'metrics/core.md',
        page: CONTRACTION,
        sentences: [
          'Every decrease in committed recurring revenue counts, whether or not the service changed.',
          'Plan downgrades, removed seats, dropped add-ons, a subscription cancelled by a customer who keeps another, price reductions, discounts applied to a running subscription and contract changes that lower the monthly value',
          'A discount with an end date takes the change_nature temporary, with a scheduled_reversal on the day it ends.',
        ],
      },
      {
        file: 'cel.md',
        page: { cel: 'adjusted-nrr' },
        sentences: [
          'It leaves temporary revenue out of the opening base and out of the movements, and it sits beside standard NRR as an internal measure of revenue quality.',
          'The standard NRR (reported to investors and boards) includes all movements regardless of change_nature.',
        ],
      },
    ],
    engine: { change: { change: 'temporary_discount', monthlyValue: 2000, changeMonthly: 500 }, reads: 'nrr' },
    related: ['does-nrr-include-price-increases', 'does-nrr-include-new-customers'],
    pages: [NRR, CONTRACTION, GRR],
  },
  {
    slug: 'is-a-pay-as-you-go-customer-active',
    topic: 'Retention and customers',
    question: 'Does a pay-as-you-go customer count as an active customer?',
    alsoAsked: ['Is a usage-only customer counted in Total Customers?', 'Is a pay-as-you-go customer in NRR?'],
    word: 'No',
    answer: 'No. The GASP Standard gives an account buying usage with no subscription the status pay_as_you_go, outside Total Customers and Net Revenue Retention (NRR).',
    rule: [
      {
        file: 'metrics/core.md',
        page: TOTAL_CUSTOMERS,
        sentences: ['A pay-as-you-go account, one that buys usage or credit packs with no subscription, holds the status pay_as_you_go and is counted by Consumption Net Revenue Retention, outside this number.'],
      },
      { file: 'metrics/core.md', page: NRR, sentences: ['Pay-as-you-go customers have no MRR and sit outside the cohort, as Snowflake keeps its on-demand customers outside its NRR.'] },
    ],
    engine: { contract: { kind: 'on_demand_usage', contractValue: 400 }, reads: 'total_customers' },
    related: ['do-prepaid-credits-count-as-arr', 'does-nrr-include-new-customers'],
    pages: [TOTAL_CUSTOMERS, NRR, CONSUMPTION_NRR],
  },
  {
    slug: 'is-arr-the-same-as-run-rate',
    topic: 'ARR, CARR and run rate',
    question: 'Is ARR the same as annualised run rate?',
    alsoAsked: ['What is the difference between ARR and run-rate revenue?', 'Does ARR mean annual recurring revenue or annual run rate?', 'Can a company report its run rate as ARR?'],
    word: 'No',
    answer: 'No. The GASP Standard\'s Annual Recurring Revenue (ARR) is the recurring revenue in place on one day. Run-Rate Revenue annualises all revenue of a recent period.',
    rule: [
      {
        file: 'metrics/core.md',
        page: ARR,
        sentences: [
          'ARR states the recurring revenue in place on one day as a yearly figure.',
          'Run-rate revenue takes in usage no commitment covers, fixed-term contracts, credits bought once and services, each of which stays out of ARR.',
          'A company that reports a run rate names it Run-Rate Revenue and states the period it annualised.',
        ],
      },
      {
        file: 'definitions.md',
        page: RUN_RATE_REVENUE,
        sentences: [
          'The revenue of a recent period, most often a month or a quarter, multiplied up to a year.',
          'It counts all the revenue of that period, recurring or not, which makes it a different measure from ARR, whose abbreviation it often carries.',
        ],
      },
    ],
    related: ['is-carr-the-same-as-arr', 'is-usage-above-a-commitment-arr', 'is-a-6-month-contract-arr'],
    pages: [ARR, RUN_RATE_REVENUE, USAGE_RUN_RATE],
  },
  {
    slug: 'is-carr-the-same-as-arr',
    topic: 'ARR, CARR and run rate',
    question: 'Is CARR the same as ARR?',
    alsoAsked: ['What is the difference between ARR and CARR?', 'Does ARR include contracts signed that have not started?', 'What is contracted ARR?'],
    word: 'No',
    answer: 'No. Under the GASP Standard Contracted Annual Recurring Revenue (CARR) is Annual Recurring Revenue (ARR) plus the annual value of signed contracts yet to start.',
    rule: [
      {
        file: 'metrics/finance.md',
        page: CARR,
        sentences: [
          'Annual Recurring Revenue (ARR) plus the annual recurring value of contracts that are signed and have not yet started, as of period end.',
          'CARR is ARR or more. The gap is the recurring revenue under contract and waiting for its start date, which the industry calls contracted and not yet live.',
        ],
      },
      { file: 'metrics/core.md', page: ARR, sentences: ['Contracted ARR (CARR), which adds contracts that are signed and have not yet started, is a metric of its own: CARR.'] },
    ],
    related: ['is-arr-the-same-as-run-rate', 'is-churn-counted-when-notice-is-given', 'does-a-ramp-deal-count-at-its-average-price'],
    pages: [ARR, CARR],
  },
];

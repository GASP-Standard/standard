/**
 * Rulings under the topics 'Retention and customers' and 'Churn'.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const MRR: PageRef = { metric: ['Core', 'mrr-monthly-recurring-revenue'] };
const NRR: PageRef = { metric: ['Core', 'net-revenue-retention-nrr'] };
const GRR: PageRef = { metric: ['Core', 'gross-revenue-retention-grr'] };
const EXPANSION: PageRef = { metric: ['Core', 'expansion-mrr'] };
const CONTRACTION: PageRef = { metric: ['Core', 'contraction-mrr'] };
const CHURNED: PageRef = { metric: ['Core', 'churned-mrr'] };
const TOTAL_CUSTOMERS: PageRef = { metric: ['Core', 'total-customers'] };
const CHURNED_CUSTOMERS: PageRef = { metric: ['Core', 'churned-customers'] };
const LOGO_CHURN: PageRef = { metric: ['Core', 'logo-churn-rate-customer-churn'] };
const REVENUE_CHURN: PageRef = { metric: ['Core', 'revenue-churn-rate'] };
const LOGO_RETENTION: PageRef = { metric: ['Customer Success', 'logo-retention-rate'] };
const RENEWAL_RATE: PageRef = { metric: ['Customer Success', 'renewal-rate'] };
const CUSTOMER: PageRef = { definition: 'customer' };
const TRIAL: PageRef = { definition: 'trial' };
const HIERARCHY: PageRef = { definition: 'hierarchy-principles' };
const PERIODS: PageRef = { definition: 'retention-metrics' };

const NRR_FORMULA = 'NRR = (Beginning MRR + Expansion MRR - Contraction MRR - Churned MRR) / Beginning MRR × 100';
const GRR_CAP = 'GRR tops out at 100%, reached with zero churn and zero contraction, because it leaves expansion out.';
const REVENUE_CHURN_FORMULA = 'Revenue Churn Rate = (Churned MRR + Contraction MRR) / Beginning MRR × 100';
const LOGO_VS_REVENUE = 'Logo churn counts customers equally. Revenue churn weights by value. Losing a few high-value customers may show low logo churn but high revenue churn.';
const FIRST_DAY = 'The customers active on the first day of the period, the same cohort NRR and GRR follow.';

export const RETENTION: Ruling[] = [
  {
    slug: 'can-nrr-be-over-100',
    topic: 'Retention and customers',
    question: 'Can NRR be over 100%?',
    alsoAsked: ['What does NRR above 100% mean?', 'Can net revenue retention exceed 100 percent?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard\'s Net Revenue Retention (NRR) counts expansion, so it passes 100% when existing customers expand by more than they lose.',
    rule: [
      {
        file: 'metrics/core.md',
        page: NRR,
        sentences: [
          'The percentage of revenue retained from existing customers over a period, including expansion, contraction and churn.',
          NRR_FORMULA,
          'Above 100%, the existing base grows on its own and new customers add on top; below it, new sales first have to replace what the base lost.',
        ],
      },
    ],
    related: ['can-grr-be-over-100', 'does-nrr-include-churned-customers', 'does-nrr-include-new-customers'],
    pages: [NRR, GRR, EXPANSION],
  },
  {
    slug: 'can-grr-be-over-100',
    topic: 'Retention and customers',
    question: 'Can GRR be over 100%?',
    alsoAsked: ['Does GRR include expansion revenue?', 'Does gross revenue retention include upsell?', 'What is the maximum gross revenue retention?'],
    word: 'No',
    answer: 'No. The GASP Standard\'s Gross Revenue Retention (GRR) leaves expansion out, so it tops out at 100%, reached with zero churn and zero contraction.',
    rule: [
      {
        file: 'metrics/core.md',
        page: GRR,
        sentences: [
          'The percentage of revenue retained from existing customers, excluding expansion revenue.',
          'GRR = (Beginning MRR - Contraction MRR - Churned MRR) / Beginning MRR × 100',
          GRR_CAP,
        ],
      },
      { file: 'definitions.md', page: { definition: 'grr-gross-revenue-retention' }, sentences: ['Percentage of revenue retained from existing customers, excluding expansion. Cannot exceed 100%.'] },
    ],
    related: ['can-nrr-be-over-100', 'is-revenue-churn-net-of-expansion'],
    pages: [GRR, NRR, EXPANSION],
  },
  {
    slug: 'does-nrr-include-churned-customers',
    topic: 'Retention and customers',
    question: 'Does NRR include customers who churned?',
    alsoAsked: ['Are churned customers in net revenue retention?', 'Does NRR only count customers still active at the end of the period?'],
    word: 'Yes',
    answer: 'Yes. Under the GASP Standard Net Revenue Retention (NRR) follows every customer active at the start of the period, so revenue lost to churn comes off it.',
    rule: [
      {
        file: 'metrics/core.md',
        page: NRR,
        sentences: [
          'The GASP Standard gets the same protection by running the formula method over the customers active at period start.',
          NRR_FORMULA,
        ],
      },
    ],
    related: ['can-nrr-be-over-100', 'does-nrr-include-new-customers', 'is-churn-rate-measured-against-customers-at-the-start'],
    pages: [NRR, CHURNED],
  },
  {
    slug: 'does-nrr-include-cross-sell',
    topic: 'Retention and customers',
    question: 'Does NRR include cross-sell?',
    alsoAsked: ['Does net revenue retention count new products sold to existing customers?', 'Is cross-sell expansion revenue?'],
    word: 'In part',
    answer: 'In part. Under the GASP Standard cross-sell is expansion, which the Market form of Net Revenue Retention (NRR) counts and the Operating form leaves out.',
    rule: [
      { file: 'metrics/core.md', page: EXPANSION, sentences: ['Upsells, cross-sells, add-ons, seat expansion, plan upgrades, price increases'] },
      {
        file: 'metrics/core.md',
        page: NRR,
        sentences: [
          'NRR-O uses the cohort method and includes only organic expansion: growth on the same product.',
          'Whether customers expand because the product gives them more value, with cross-sell, reactivation and pricing taken out.',
          'It counts every expansion plus reactivation of cohort customers and reads no expansion_classification, so an event with no tag counts in it.',
        ],
      },
    ],
    related: ['does-nrr-include-price-increases', 'can-nrr-be-over-100'],
    pages: [NRR, EXPANSION],
  },
  {
    slug: 'is-ndr-the-same-as-nrr',
    topic: 'Retention and customers',
    question: 'Is NDR the same as NRR?',
    alsoAsked: ['What is the difference between net dollar retention and net revenue retention?', 'Is gross dollar retention the same as GRR?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard treats Net Dollar Retention (NDR) as another name for Net Revenue Retention (NRR), one measure under one definition.',
    rule: [
      { file: 'metrics/core.md', page: NRR, sentences: ['Also known as Net Dollar Retention (NDR).'] },
      { file: 'metrics/core.md', page: GRR, sentences: ['The percentage of revenue retained from existing customers, excluding expansion revenue. Also known as Gross Dollar Retention.'] },
    ],
    related: ['can-nrr-be-over-100', 'can-grr-be-over-100'],
    pages: [NRR, GRR],
  },
  {
    slug: 'does-a-customer-with-several-subscriptions-count-once',
    topic: 'Retention and customers',
    question: 'Does a customer with several subscriptions count once?',
    alsoAsked: ['Is cancelling one of two subscriptions churn?', 'Should customer count be by account or by subscription?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts one customer per billing entity, whatever its number of subscriptions. The customer churns when the last one ends.',
    rule: [
      { file: 'metrics/core.md', page: TOTAL_CUSTOMERS, sentences: ['One customer is one billing entity, whatever its number of users, seats or subscriptions (see Customer).'] },
      { file: 'metrics/core.md', page: CHURNED_CUSTOMERS, sentences: ['The number of customers lost in the period: customers whose last active subscription ended.', 'Customers whose MRR fell but who kept at least one active subscription (contraction).'] },
      { file: 'metrics/core.md', page: CONTRACTION, sentences: ['a subscription cancelled by a customer who keeps another'] },
      { file: 'definitions.md', page: HIERARCHY, sentences: ['Customers own subscriptions, not the reverse.'] },
    ],
    related: ['does-a-downgrade-count-as-churn', 'does-a-free-or-trial-user-count-as-a-customer'],
    pages: [TOTAL_CUSTOMERS, CHURNED_CUSTOMERS, CONTRACTION, CUSTOMER],
  },
  {
    slug: 'does-a-free-or-trial-user-count-as-a-customer',
    topic: 'Retention and customers',
    question: 'Does a free or trial user count as a customer?',
    alsoAsked: ['Are free plan accounts included in customer count?', 'Do trial accounts count as active customers?'],
    word: 'No',
    answer: 'No. Under the GASP Standard trial and free accounts are not customers until they pay, so they stay out of Total Customers and Logo Churn Rate.',
    rule: [
      { file: 'metrics/core.md', page: TOTAL_CUSTOMERS, sentences: ['Trial and free accounts are not customers until they pay.'] },
      { file: 'definitions.md', page: CUSTOMER, sentences: ['An entity (company/account) with a paid subscription.', 'Not: Trial users, free tier users'] },
      { file: 'definitions.md', page: TRIAL, sentences: ['Not: A customer, until it converts'] },
    ],
    related: ['does-a-customer-with-several-subscriptions-count-once', 'is-a-pay-as-you-go-customer-active'],
    pages: [TOTAL_CUSTOMERS, LOGO_CHURN, CUSTOMER, TRIAL],
  },
  {
    slug: 'does-a-downgrade-count-as-churn',
    topic: 'Churn',
    question: 'Does a downgrade count as churn?',
    alsoAsked: ['Is contraction the same as churn?', 'Do removed seats count as churn?'],
    word: 'In part',
    answer: 'In part. The GASP Standard counts a downgrade as contraction, which Revenue Churn Rate includes and Logo Churn Rate leaves out.',
    rule: [
      {
        file: 'metrics/core.md',
        page: CONTRACTION,
        sentences: ['The reduction in MRR from existing customers who remain customers.', 'Plan downgrades, removed seats, dropped add-ons'],
      },
      { file: 'metrics/core.md', page: REVENUE_CHURN, sentences: [REVENUE_CHURN_FORMULA, 'Contraction is not logo churn'] },
      { file: 'metrics/core.md', page: CHURNED_CUSTOMERS, sentences: ['Customers whose MRR fell but who kept at least one active subscription (contraction).'] },
    ],
    related: ['is-a-downgrade-to-a-free-plan-churn', 'is-logo-churn-the-same-as-revenue-churn', 'does-a-customer-with-several-subscriptions-count-once', 'does-a-temporary-discount-change-nrr'],
    pages: [CONTRACTION, REVENUE_CHURN, LOGO_CHURN, CHURNED],
  },
  {
    slug: 'is-a-downgrade-to-a-free-plan-churn',
    topic: 'Churn',
    question: 'Is a downgrade to a free plan churn?',
    alsoAsked: ['Is moving from a paid plan to a free plan churn or contraction?', 'Does a customer who downgrades to freemium still count as a customer?', 'Is a paid to free downgrade Churned MRR?'],
    word: 'Yes',
    answer: 'Yes. Under the GASP Standard a customer who leaves every paid plan for a free plan has churned and their recurring revenue churns on the day the paid plan ends.',
    rule: [
      {
        file: 'metrics/core.md',
        page: MRR,
        sentences: [
          'A customer who leaves every paid plan for a free plan has stopped paying and is no longer a customer, though their users may stay.',
          'The MRR they held is Churned MRR and they are a churned customer on the day the paid plan ends, so they leave Total Customers and count as lost in Logo Churn Rate, Net Revenue Retention and Gross Revenue Retention.',
          'A customer who moves one subscription to a free plan and keeps another that is paid has contracted, as with any downgrade.',
        ],
      },
      { file: 'definitions.md', page: CUSTOMER, sentences: ['An entity (company/account) with a paid subscription.', 'Not: Trial users, free tier users'] },
    ],
    related: ['does-a-downgrade-count-as-churn', 'does-a-free-or-trial-user-count-as-a-customer', 'is-logo-churn-the-same-as-revenue-churn'],
    pages: [CHURNED, CONTRACTION, LOGO_CHURN, TOTAL_CUSTOMERS, CUSTOMER],
  },
  {
    slug: 'is-logo-churn-the-same-as-revenue-churn',
    topic: 'Churn',
    question: 'Is logo churn the same as revenue churn?',
    alsoAsked: ['What is the difference between customer churn and revenue churn?', 'Is customer churn rate the same as MRR churn rate?'],
    word: 'No',
    answer: 'No. The GASP Standard\'s Logo Churn Rate counts customers lost, each equally, while Revenue Churn Rate weights the loss by value, churn and contraction alike.',
    rule: [
      { file: 'metrics/core.md', page: LOGO_CHURN, sentences: ['Logo Churn Rate = Customers lost in period / Customers at start of period × 100', LOGO_VS_REVENUE] },
      {
        file: 'metrics/core.md',
        page: REVENUE_CHURN,
        sentences: [REVENUE_CHURN_FORMULA, 'Revenue Churn and Logo Churn are not additive. One measures dollars, the other measures logos.'],
      },
      { file: 'definitions.md', page: HIERARCHY, sentences: ['Specify logo churn (customer), MRR churn (subscription) or seat churn (license).'] },
    ],
    related: ['does-a-downgrade-count-as-churn', 'is-revenue-churn-net-of-expansion'],
    pages: [LOGO_CHURN, REVENUE_CHURN],
  },
  {
    slug: 'is-churn-rate-measured-against-customers-at-the-start',
    topic: 'Churn',
    question: 'Is churn rate measured against customers at the start of the period?',
    alsoAsked: ['Should the churn rate denominator be starting or ending customers?', 'Do customers who join and leave in the same month count in churn rate?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard divides customers lost by customers active on the first day, so one who joins and churns inside the period stays out of the rate.',
    rule: [
      {
        file: 'metrics/core.md',
        page: LOGO_CHURN,
        sentences: [
          'Logo Churn Rate = Customers lost in period / Customers at start of period × 100',
          FIRST_DAY,
          'A customer lost in the period counts when they were a customer on that day, so the rate stays between 0% and 100%. A customer who joins and churns inside the period appears in Churned Customers and sits outside this rate.',
        ],
      },
      {
        file: 'metrics/core.md',
        page: REVENUE_CHURN,
        sentences: ['MRR lost by a customer who joins inside the period appears in Churned MRR and Contraction MRR and sits outside this rate.'],
      },
    ],
    related: ['is-annual-churn-twelve-times-monthly-churn', 'does-nrr-include-churned-customers'],
    pages: [LOGO_CHURN, REVENUE_CHURN, CHURNED_CUSTOMERS],
  },
  {
    slug: 'is-annual-churn-twelve-times-monthly-churn',
    topic: 'Churn',
    question: 'Is annual churn twelve times monthly churn?',
    alsoAsked: ['How is monthly churn converted to annual churn?', 'Can monthly churn rate be multiplied by 12?'],
    word: 'No',
    answer: 'No. The GASP Standard holds that monthly churn times 12 is not the annual rate and annualises Revenue Churn Rate as 1 - (1 - monthly rate)^12.',
    rule: [
      { file: 'definitions.md', page: PERIODS, sentences: ['Always specify which; monthly × 12 ≠ annual', 'Annualise for comparison: 1 - (1 - monthly rate)^12'] },
      { file: 'metrics/core.md', page: LOGO_CHURN, sentences: ['Monthly or annual basis. Always specify which.'] },
    ],
    related: ['is-churn-rate-measured-against-customers-at-the-start', 'is-logo-churn-the-same-as-revenue-churn'],
    pages: [LOGO_CHURN, REVENUE_CHURN, PERIODS],
  },
  {
    slug: 'is-revenue-churn-net-of-expansion',
    topic: 'Churn',
    question: 'Is revenue churn net of expansion?',
    alsoAsked: ['Is revenue churn rate gross or net?', 'Should expansion be netted against revenue churn?'],
    word: 'No',
    answer: 'No. The GASP Standard\'s Revenue Churn Rate is gross, counting churn and contraction without netting expansion. Net Revenue Retention (NRR) is the net view.',
    rule: [
      {
        file: 'metrics/core.md',
        page: REVENUE_CHURN,
        sentences: [
          REVENUE_CHURN_FORMULA,
          'This is gross revenue churn: it measures losses only, without netting against expansion. It is the canonical formula because it isolates the leakage.',
          'Use NRR for the net view instead.',
          'so the rate equals 100% less GRR over the same period and stays between 0% and 100%.',
        ],
      },
    ],
    related: ['is-logo-churn-the-same-as-revenue-churn', 'can-grr-be-over-100'],
    pages: [REVENUE_CHURN, GRR, NRR],
  },
  {
    slug: 'is-renewal-rate-the-same-as-retention-rate',
    topic: 'Churn',
    question: 'Is renewal rate the same as retention rate?',
    alsoAsked: ['What is the difference between renewal rate and logo retention?', 'Is renewal rate the same as GRR?'],
    word: 'No',
    answer: 'No. The GASP Standard\'s Renewal Rate counts the contracts up for renewal in the period that renewed, while Logo Retention Rate follows every customer.',
    rule: [
      {
        file: 'metrics/customer-success.md',
        page: RENEWAL_RATE,
        sentences: ['The percentage of subscriptions whose term ended in the period that renewed.', 'Renewal Rate = Contracts renewed / Contracts up for renewal × 100', 'Always specify logo or value basis.'],
      },
      { file: 'metrics/customer-success.md', page: LOGO_RETENTION, sentences: ['The percentage of customers retained over a period.', 'Logo Retention Rate = 100% - Logo Churn Rate'] },
      { file: 'metrics/core.md', page: LOGO_CHURN, sentences: [FIRST_DAY] },
    ],
    related: ['is-churn-rate-measured-against-customers-at-the-start', 'can-grr-be-over-100'],
    pages: [RENEWAL_RATE, LOGO_RETENTION, LOGO_CHURN, GRR],
  },
];

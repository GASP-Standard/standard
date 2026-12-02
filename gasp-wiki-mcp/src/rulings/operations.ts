/**
 * Rulings under the topics 'Sales and pipeline' and 'Product, support and satisfaction'.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const PIPELINE_VALUE: PageRef = { metric: ['Sales', 'pipeline-value'] };
const PIPELINE_COVERAGE: PageRef = { metric: ['Sales', 'pipeline-coverage-ratio'] };
const WIN_RATE: PageRef = { metric: ['Sales', 'win-rate'] };
const CLOSE_RATE: PageRef = { metric: ['Sales', 'opportunity-to-close-rate'] };
const SALES_CYCLE: PageRef = { metric: ['Sales', 'sales-cycle-length'] };
const MQLS: PageRef = { metric: ['Marketing', 'marketing-qualified-leads-mqls'] };
const SQLS: PageRef = { metric: ['Marketing', 'sales-qualified-leads-sqls'] };
const MQL_TO_SQL: PageRef = { metric: ['Marketing', 'mql-to-sql-rate'] };
const LVR: PageRef = { metric: ['Marketing', 'lead-velocity-rate-lvr'] };
const DAU: PageRef = { metric: ['Product', 'daily-active-users-dau'] };
const WAU: PageRef = { metric: ['Product', 'weekly-active-users-wau'] };
const MAU: PageRef = { metric: ['Product', 'monthly-active-users-mau'] };
const TRIAL_TO_PAID: PageRef = { metric: ['Product', 'trial-to-paid-conversion-rate'] };
const FRT: PageRef = { metric: ['Support', 'first-response-time-frt'] };
const RESOLUTION_TIME: PageRef = { metric: ['Support', 'resolution-time-time-to-resolution'] };
const CSAT: PageRef = { metric: ['Support', 'customer-satisfaction-score-csat'] };
const ONBOARDING_CSAT: PageRef = { metric: ['Onboarding', 'onboarding-csat'] };
const NPS: PageRef = { metric: ['Core', 'nps-net-promoter-score'] };
const ONBOARDING_NPS: PageRef = { metric: ['Onboarding', 'onboarding-nps'] };

export const OPERATIONS: Ruling[] = [
  {
    slug: 'does-win-rate-include-open-deals',
    topic: 'Sales and pipeline',
    question: 'Does win rate include open deals?',
    alsoAsked: ['Are open opportunities in the win rate denominator?', 'Should disqualified deals count in win rate?', 'Is win rate won deals divided by all opportunities?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Win Rate as deals won over deals won plus deals lost, so open deals and deals disqualified before the qualified stage stay out.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: WIN_RATE,
        sentences: [
          'The percentage of qualified opportunities closed in the period that were won.',
          'Win Rate = Deals Won / (Deals Won + Deals Lost) × 100',
          'Exclude open deals and deals disqualified before reaching qualified stage.',
        ],
      },
    ],
    related: ['is-win-rate-the-same-as-close-rate', 'is-pipeline-coverage-based-on-weighted-pipeline'],
    pages: [WIN_RATE, CLOSE_RATE, { definition: 'win-rate' }],
  },
  {
    slug: 'is-win-rate-the-same-as-close-rate',
    topic: 'Sales and pipeline',
    question: 'Is win rate the same as close rate?',
    alsoAsked: ['What is the difference between win rate and close rate?', 'Is opportunity-to-close rate the same as win rate?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard treats close rate and Win Rate as one measure: qualified opportunities won over those won or lost.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: CLOSE_RATE,
        sentences: [
          'The percentage of qualified opportunities that close as won. Also called Close Rate.',
          'The GASP Standard computes it as Win Rate. The two names describe the same measure, taken from the qualified opportunity stage.',
        ],
      },
      { file: 'metrics/sales.md', page: WIN_RATE, sentences: ['Win Rate = Deals Won / (Deals Won + Deals Lost) × 100'] },
    ],
    related: ['does-win-rate-include-open-deals', 'is-an-mql-the-same-as-an-sql'],
    pages: [WIN_RATE, CLOSE_RATE, { definition: 'win-rate' }],
  },
  {
    slug: 'is-sales-cycle-measured-from-lead-creation',
    topic: 'Sales and pipeline',
    question: 'Is sales cycle length measured from lead creation?',
    alsoAsked: ['Does the sales cycle start at first contact?', 'Does sales cycle length include lost deals?', 'When does the sales cycle start?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Sales Cycle Length from opportunity creation to close, averaged over the deals won in the period.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: SALES_CYCLE,
        sentences: [
          'The average time from opportunity creation to close.',
          'Sales Cycle = Average of (Close date - Opportunity created date) for deals won in the period',
          'Measured in days. Report the median of the same deals beside the average, since a few long deals skew the mean.',
        ],
      },
      { file: 'definitions.md', page: { definition: 'sales-cycle' }, sentences: ['Time from opportunity creation to close.'] },
    ],
    related: ['does-win-rate-include-open-deals', 'is-an-mql-the-same-as-an-sql'],
    pages: [SALES_CYCLE, { definition: 'sales-cycle' }],
  },
  {
    slug: 'is-pipeline-coverage-based-on-weighted-pipeline',
    topic: 'Sales and pipeline',
    question: 'Is pipeline coverage calculated on weighted pipeline?',
    alsoAsked: ['Should pipeline coverage use weighted pipeline?', 'Does pipeline coverage use stage probability?'],
    word: 'No',
    answer: 'No. The GASP Standard divides unweighted pipeline by quota, since the 1 / Win Rate rule already applies the conversion a weighted pipeline would count twice.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: PIPELINE_COVERAGE,
        sentences: [
          'The ratio of unweighted pipeline value to quota for the period.',
          'Pipeline Coverage = Unweighted Pipeline Value / Quota for Period',
          'Use the unweighted Pipeline Value (open opportunities at full deal value). The 1 / Win Rate rule below already applies the conversion, so a stage-weighted pipeline would count it twice.',
        ],
      },
    ],
    related: ['does-win-rate-include-open-deals', 'is-win-rate-the-same-as-close-rate'],
    pages: [PIPELINE_COVERAGE, PIPELINE_VALUE, WIN_RATE, { definition: 'pipeline-coverage' }],
  },
  {
    slug: 'is-an-mql-the-same-as-an-sql',
    topic: 'Marketing',
    question: 'Is an MQL the same as an SQL?',
    alsoAsked: ['What is the difference between an MQL and an SQL?', 'When does an MQL become an SQL?'],
    word: 'No',
    answer: 'No. Under the GASP Standard a Marketing Qualified Lead (MQL) becomes a Sales Qualified Lead (SQL) once sales accepts it as worth pursuing.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: MQLS,
        sentences: [
          'Leads that have demonstrated sufficient engagement and intent to warrant sales attention, based on criteria established between marketing and sales.',
          'MQLs show engagement but not confirmed buying intent. SQLs pass sales qualification (BANT: Budget, Authority, Need, Timeline).',
        ],
      },
      { file: 'metrics/marketing.md', page: SQLS, sentences: ['MQLs accepted by sales as worth pursuing.'] },
      { file: 'definitions.md', page: { definition: 'sql-sales-qualified-lead' }, sentences: ['An MQL accepted by sales as worth pursuing.'] },
    ],
    related: ['does-lead-velocity-rate-count-all-leads', 'is-sales-cycle-measured-from-lead-creation'],
    pages: [MQLS, SQLS, MQL_TO_SQL, { definition: 'mql-marketing-qualified-lead' }, { definition: 'sql-sales-qualified-lead' }],
  },
  {
    slug: 'does-lead-velocity-rate-count-all-leads',
    topic: 'Marketing',
    question: 'Does lead velocity rate count all leads?',
    alsoAsked: ['Is LVR based on raw leads or qualified leads?', 'Does lead velocity rate use MQLs?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Lead Velocity Rate (LVR) as month-over-month growth in qualified leads (MQLs), leaving raw leads out.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: LVR,
        sentences: ['Month-over-month growth in qualified leads (MQLs).', 'LVR counts qualified leads (MQLs), not raw leads.'],
      },
    ],
    related: ['is-an-mql-the-same-as-an-sql'],
    pages: [LVR, MQLS],
  },
  {
    slug: 'does-dau-count-a-user-who-only-logged-in',
    topic: 'Product, support and satisfaction',
    question: 'Does DAU count a user who only logged in?',
    alsoAsked: ['Is a login an active user?', 'Does MAU count users who only log in?', 'Does a login count as activity for daily active users?'],
    word: 'No',
    answer: 'No. Under the GASP Standard Daily Active Users (DAU) counts users who took a core action defined per product. A login on its own does not qualify.',
    rule: [
      {
        file: 'metrics/product.md',
        page: DAU,
        sentences: [
          'Unique users who performed a meaningful action in the product on a given day.',
          'Qualifying activity: A core action, defined per product, that the user chose to take. Logging in on its own does not qualify.',
        ],
      },
      { file: 'metrics/product.md', page: MAU, sentences: ['MAU = Count of unique users with qualifying activity in 30-day period'] },
      { file: 'definitions.md', page: { definition: 'active-user' }, sentences: ['Qualifying action: Defined per product; must be intentional engagement'] },
    ],
    related: ['is-trial-conversion-counted-by-start-date'],
    pages: [DAU, WAU, MAU, { definition: 'active-user' }, { definition: 'dau-wau-mau' }],
  },
  {
    slug: 'is-trial-conversion-counted-by-start-date',
    topic: 'Product, support and satisfaction',
    question: 'Is trial conversion rate counted by trial start date?',
    alsoAsked: ['How should trials still running be counted in trial-to-paid conversion?', 'Does a proof of concept count as a free trial?'],
    word: 'No',
    answer: 'No. The GASP Standard counts Trial-to-Paid Conversion Rate by the date each trial ended, so every trial in the denominator has an outcome.',
    rule: [
      {
        file: 'metrics/product.md',
        page: TRIAL_TO_PAID,
        sentences: [
          'The percentage of trials that ended in the period and became paying customers.',
          'Trials are counted by the date they ended, not started, so every trial in the denominator has an outcome. A trial that converts before its end date ends on the day it converts.',
          'A proof of concept run by sales is an opportunity stage, not a trial.',
        ],
      },
    ],
    related: ['does-dau-count-a-user-who-only-logged-in', 'do-paid-pilots-count-as-arr'],
    pages: [TRIAL_TO_PAID, { definition: 'trial' }],
  },
  {
    slug: 'does-first-response-time-count-an-automated-reply',
    topic: 'Product, support and satisfaction',
    question: 'Does first response time count an automated reply?',
    alsoAsked: ['Does an auto-acknowledgement stop the first response time clock?', 'Does a chatbot reply count as a first response?'],
    word: 'No',
    answer: 'No. The GASP Standard measures First Response Time (FRT) to the first human response, so an automated acknowledgement leaves the clock running.',
    rule: [
      { file: 'metrics/support.md', page: FRT, sentences: ['Time from ticket creation to first human response.'] },
      { file: 'definitions.md', page: { definition: 'frt-first-response-time' }, sentences: ['Time from ticket/request to first human response.'] },
    ],
    related: ['is-first-response-time-an-average', 'is-csat-an-average-score'],
    pages: [FRT, { definition: 'frt-first-response-time' }],
  },
  {
    slug: 'is-first-response-time-an-average',
    topic: 'Product, support and satisfaction',
    question: 'Is first response time an average?',
    alsoAsked: ['Should first response time be reported as a median or an average?', 'Is resolution time an average?'],
    word: 'No',
    answer: 'No. The GASP Standard reports First Response Time (FRT) and Resolution Time as medians, since a few slow tickets skew an average.',
    rule: [
      {
        file: 'metrics/support.md',
        page: FRT,
        sentences: ['FRT = Median of (First response timestamp - Ticket created timestamp)', 'Use median, not average (outliers skew averages).'],
      },
      { file: 'metrics/support.md', page: RESOLUTION_TIME, sentences: ['Resolution Time = Median of (Resolution timestamp - Ticket created timestamp)'] },
    ],
    related: ['does-first-response-time-count-an-automated-reply'],
    pages: [FRT, RESOLUTION_TIME, { definition: 'frt-first-response-time' }, { definition: 'resolution-time' }],
  },
  {
    slug: 'is-csat-an-average-score',
    topic: 'Product, support and satisfaction',
    question: 'Is CSAT an average score?',
    alsoAsked: ['Does a 3 out of 5 count as satisfied in CSAT?', 'Does CSAT count customers who did not respond?', 'Is CSAT the average rating out of 5?'],
    word: 'No',
    answer: 'No. The GASP Standard reports Customer Satisfaction Score (CSAT) as the share of survey responses that rate 4 or 5 on a 5-point scale.',
    rule: [
      {
        file: 'metrics/support.md',
        page: CSAT,
        sentences: ['CSAT = Positive responses / Total responses × 100', 'GASP uses a 5-point scale and counts the top two ratings (4 and 5) as positive.'],
      },
      { file: 'metrics/onboarding.md', page: ONBOARDING_CSAT, sentences: ['Positive means 4 or 5 on a 5-point scale.'] },
    ],
    related: ['is-nps-a-percentage', 'does-first-response-time-count-an-automated-reply'],
    pages: [CSAT, ONBOARDING_CSAT, { definition: 'csat-customer-satisfaction-score' }],
  },
  {
    slug: 'is-nps-a-percentage',
    topic: 'Product, support and satisfaction',
    question: 'Is NPS a percentage?',
    alsoAsked: ['Should NPS be shown with a percent sign?', 'Is a Net Promoter Score of 40 the same as 40%?'],
    word: 'No',
    answer: 'No. The GASP Standard reports Net Promoter Score (NPS) as a score from -100 to +100: the percentage of promoters less the percentage of detractors.',
    rule: [
      { file: 'metrics/core.md', page: NPS, sentences: ['NPS = % Promoters - % Detractors', 'Score Range: -100 to +100'] },
      { file: 'definitions.md', page: { definition: 'nps-net-promoter-score' }, sentences: ['% Promoters (9-10 rating) minus % Detractors (0-6 rating).'] },
    ],
    related: ['is-csat-an-average-score'],
    pages: [NPS, ONBOARDING_NPS, { definition: 'nps-net-promoter-score' }],
  },
];

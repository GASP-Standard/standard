/**
 * Rulings on marketing, sales and partner metrics, under the topics 'Sales and pipeline',
 * 'Acquisition cost and payback', 'Contract value' and 'Churn'.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const PIPELINE_VALUE: PageRef = { metric: ['Sales', 'pipeline-value'] };
const PIPELINE_COVERAGE: PageRef = { metric: ['Sales', 'pipeline-coverage-ratio'] };
const PIPELINE_VELOCITY: PageRef = { metric: ['Sales', 'pipeline-velocity'] };
const WIN_RATE: PageRef = { metric: ['Sales', 'win-rate'] };
const SALES_CYCLE: PageRef = { metric: ['Sales', 'sales-cycle-length'] };
const ACV: PageRef = { metric: ['Sales', 'acv-annual-contract-value'] };
const DEAL_SIZE: PageRef = { metric: ['Sales', 'average-deal-size'] };
const REVENUE_PER_REP: PageRef = { metric: ['Sales', 'revenue-per-rep'] };
const QUOTA_ATTAINMENT: PageRef = { metric: ['Sales', 'quota-attainment'] };
const ACTIVITY: PageRef = { metric: ['Sales', 'activity-metrics-diagnostic'] };
const CAC: PageRef = { metric: ['Core', 'cac-customer-acquisition-cost'] };
const MARKETING_CAC: PageRef = { metric: ['Marketing', 'marketing-cac'] };
const CAC_BY_CHANNEL: PageRef = { metric: ['Marketing', 'cac-by-channel'] };
const SOURCED_PIPELINE: PageRef = { metric: ['Marketing', 'marketing-sourced-pipeline'] };
const SOURCED_REVENUE: PageRef = { metric: ['Marketing', 'marketing-sourced-revenue'] };
const INFLUENCED: PageRef = { metric: ['Marketing', 'marketing-influenced-pipelinerevenue'] };
const ROAS: PageRef = { metric: ['Marketing', 'paid-media-efficiency-roas'] };
const OPEN_RATE: PageRef = { metric: ['Marketing', 'email-open-rate'] };
const CLICK_RATE: PageRef = { metric: ['Marketing', 'email-click-rate'] };
const CLICK_TO_OPEN: PageRef = { metric: ['Marketing', 'email-click-to-open-rate'] };
const BOUNCE_RATE: PageRef = { metric: ['Marketing', 'email-bounce-rate'] };
const BRAND_AWARENESS: PageRef = { metric: ['Marketing', 'brand-awareness'] };
const SHARE_OF_VOICE: PageRef = { metric: ['Marketing', 'share-of-voice'] };
const ACTIVE_PARTNERS: PageRef = { metric: ['Partnerships', 'total-active-partners'] };
const PARTNER_ACTIVATION: PageRef = { metric: ['Partnerships', 'partner-activation-rate'] };
const PARTNER_CHURN: PageRef = { metric: ['Partnerships', 'partner-churn-rate'] };
const PARTNER_SOURCED: PageRef = { metric: ['Partnerships', 'partner-sourced-revenue'] };
const PARTNER_INFLUENCED: PageRef = { metric: ['Partnerships', 'partner-influenced-revenue'] };
const CHANNEL_SHARE: PageRef = { metric: ['Partnerships', 'channel-revenue-percentage'] };
const AVERAGE_PARTNER_REVENUE: PageRef = { metric: ['Partnerships', 'average-partner-revenue'] };
const PARTNER_SALES_CYCLE: PageRef = { metric: ['Partnerships', 'partner-sales-cycle'] };
const PARTNER: PageRef = { definition: 'partner' };
const DEAL_REGISTRATION: PageRef = { definition: 'deal-registration' };

// The sentences of the email metrics, quoted by several rulings.
const DELIVERED = 'Delivered emails are emails sent less emails bounced. Opens and clicks are unique: a recipient who opens one email four times counts once.';
const INFLUENCED_INCLUDES_SOURCED = 'Total partner revenue is Partner-Influenced Revenue: closed revenue on every deal with a partner involved, partner-sourced deals included.';

export const GTM: Ruling[] = [
  {
    slug: 'is-pipeline-value-weighted',
    topic: 'Sales and pipeline',
    question: 'Is pipeline value weighted by stage probability?',
    alsoAsked: ['Should pipeline be reported weighted or unweighted?', 'Is pipeline value the full deal value of open opportunities?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard weights Pipeline Value by stage probability unless the figure is stated as unweighted. Every report says which form it shows.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: PIPELINE_VALUE,
        sentences: [
          'Total value of open sales opportunities, weighted by stage probability unless stated as unweighted.',
          'Pipeline Value = Sum of (Deal value × Stage probability) for all open opportunities',
          'Always specify whether weighted or unweighted.',
        ],
      },
    ],
    related: ['is-pipeline-coverage-based-on-weighted-pipeline', 'is-pipeline-velocity-the-same-as-sales-velocity'],
    pages: [PIPELINE_VALUE, PIPELINE_COVERAGE, { definition: 'pipeline' }],
  },
  {
    slug: 'is-pipeline-velocity-the-same-as-sales-velocity',
    topic: 'Sales and pipeline',
    question: 'Is pipeline velocity the same as sales velocity?',
    alsoAsked: ['What is the difference between sales velocity and pipeline velocity?', 'Is deal velocity the same as sales velocity?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard treats Pipeline Velocity, Sales Velocity and Deal Velocity as one measure of how fast pipeline converts to revenue.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: PIPELINE_VELOCITY,
        sentences: [
          'The speed at which pipeline converts to revenue. Also called Sales Velocity or Deal Velocity.',
          'Pipeline Velocity = (# Opportunities × Win Rate × Average Deal Size) / Sales Cycle Length',
        ],
      },
    ],
    related: ['is-pipeline-value-weighted', 'is-win-rate-the-same-as-close-rate', 'is-average-deal-size-the-same-as-acv'],
    pages: [PIPELINE_VELOCITY, WIN_RATE, DEAL_SIZE, SALES_CYCLE],
  },
  {
    slug: 'is-average-deal-size-the-same-as-acv',
    topic: 'Contract value',
    question: 'Is average deal size the same as ACV?',
    alsoAsked: ['What is the difference between deal size and annual contract value?', 'Is average deal size annualised?'],
    word: 'No',
    answer: 'No. The GASP Standard takes Average Deal Size at total contract value and Annual Contract Value (ACV) at one year, so a 3-year $150K deal is $50K ACV.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: DEAL_SIZE,
        sentences: [
          'The average total value of deals won in the period (total contract value, not annualised).',
          'Difference from ACV: Average Deal Size uses total contract value (TCV). ACV annualises multi-year deals.',
          'Example: A 3-year, $150K deal = $150K deal size, but $50K ACV.',
        ],
      },
    ],
    related: ['is-acv-the-same-as-arr', 'does-tcv-include-one-time-fees-and-services', 'is-pipeline-velocity-the-same-as-sales-velocity'],
    pages: [DEAL_SIZE, ACV, { definition: 'tcv-total-contract-value' }],
  },
  {
    slug: 'does-revenue-per-rep-count-all-sales-staff',
    topic: 'Sales and pipeline',
    question: 'Does revenue per rep divide by all sales staff?',
    alsoAsked: ['Should SDRs count in revenue per rep?', 'Does revenue per rep include renewals?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Revenue per Rep as new revenue closed in the period over the number of quota-carrying reps alone.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: REVENUE_PER_REP,
        sentences: [
          'New revenue closed in the period divided by the number of quota-carrying reps.',
          'Revenue per Rep = Total New Revenue / Number of Quota-Carrying Reps',
        ],
      },
    ],
    related: ['does-a-cancelled-meeting-count-as-booked', 'is-average-deal-size-the-same-as-acv'],
    pages: [REVENUE_PER_REP, QUOTA_ATTAINMENT],
  },
  {
    slug: 'does-a-cancelled-meeting-count-as-booked',
    topic: 'Sales and pipeline',
    question: 'Does a cancelled meeting count as a meeting booked?',
    alsoAsked: ['When does a sales meeting count as booked?', 'Should cancelled meetings be removed from meetings booked?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts a meeting as booked on the day the invitation goes to the prospect. A later cancellation leaves it in the count.',
    rule: [
      {
        file: 'metrics/sales.md',
        page: ACTIVITY,
        sentences: [
          'A meeting counts as booked on the day the invitation goes to the prospect. A meeting cancelled later stays in the count, so read demos delivered beside meetings booked.',
        ],
      },
    ],
    related: ['does-revenue-per-rep-count-all-sales-staff', 'is-sales-cycle-measured-from-lead-creation'],
    pages: [ACTIVITY],
  },
  {
    slug: 'is-marketing-cac-calculated-on-marketing-sourced-customers',
    topic: 'Marketing',
    question: 'Is marketing CAC calculated on marketing-sourced customers only?',
    alsoAsked: ['What is the denominator of marketing CAC?', 'Does marketing CAC divide by all new customers?'],
    word: 'No',
    answer: 'No. The GASP Standard divides marketing cost by all new customers in the period for Marketing CAC, whichever channel brought them in.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: MARKETING_CAC,
        sentences: [
          'Marketing-only portion of acquisition cost: go-to-market cost booked to the marketing cost centre, divided by all new customers in the period.',
          'Marketing CAC = Marketing spend / New customers acquired',
        ],
      },
    ],
    related: ['does-cac-by-channel-include-salaries', 'does-cac-include-salaries'],
    pages: [MARKETING_CAC, CAC, CAC_BY_CHANNEL],
  },
  {
    slug: 'does-cac-by-channel-include-salaries',
    topic: 'Marketing',
    question: 'Does CAC by channel include salaries?',
    alsoAsked: ['Is channel CAC based on ad spend only?', 'Is CAC by channel attributed to the first touch?'],
    word: 'No',
    answer: 'No. The GASP Standard computes CAC by Channel from campaign ad spend alone, since the cost ledger records no channel. Deals count under their first touch.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: CAC_BY_CHANNEL,
        sentences: [
          'Channel CAC = Channel ad spend / Deals won in period via channel',
          'Spend is campaign ad spend, which records its channel. New customers are deals won in the period, attributed to their first-touch channel. The cost ledger has no channel, so ledger cost cannot be split this way; Marketing CAC remains the total.',
        ],
      },
    ],
    related: ['is-marketing-cac-calculated-on-marketing-sourced-customers', 'does-cac-include-salaries', 'is-roas-calculated-on-pipeline'],
    pages: [CAC_BY_CHANNEL, MARKETING_CAC, CAC],
  },
  {
    slug: 'is-marketing-sourced-pipeline-the-same-as-marketing-influenced',
    topic: 'Marketing',
    question: 'Is marketing-sourced the same as marketing-influenced pipeline?',
    alsoAsked: ['Is marketing-sourced pipeline the same as marketing-influenced pipeline?', 'Is marketing-sourced pipeline first touch or multi-touch?', 'What is the difference between marketing-sourced and marketing-influenced revenue?'],
    word: 'No',
    answer: 'No. The GASP Standard counts marketing-sourced pipeline where marketing made the first touch and marketing-influenced pipeline where it made any touch.',
    rule: [
      { file: 'metrics/marketing.md', page: SOURCED_PIPELINE, sentences: ['Pipeline value attributed to marketing efforts (first-touch attribution).'] },
      { file: 'metrics/marketing.md', page: SOURCED_REVENUE, sentences: ['Closed revenue attributed to marketing efforts (first-touch attribution).'] },
      {
        file: 'metrics/marketing.md',
        page: INFLUENCED,
        sentences: [
          'Pipeline or revenue where marketing touched the deal at any point (multi-touch attribution).',
          'Typically 2-3x higher than sourced (multiple touches on most B2B deals).',
        ],
      },
    ],
    related: ['does-partner-influenced-revenue-include-partner-sourced-deals', 'is-roas-calculated-on-pipeline'],
    pages: [SOURCED_PIPELINE, SOURCED_REVENUE, INFLUENCED],
  },
  {
    slug: 'is-roas-calculated-on-pipeline',
    topic: 'Marketing',
    question: 'Is ROAS calculated on pipeline?',
    alsoAsked: ['Does return on ad spend use closed revenue or pipeline?', 'Is B2B ROAS based on opportunities created?'],
    word: 'No',
    answer: 'No. The GASP Standard computes return on ad spend (ROAS) from closed won revenue on the paid ads channel over paid ad spend, so open pipeline stays out.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: ROAS,
        sentences: [
          'Return on ad spend: closed won revenue from the paid ads channel in the period, divided by paid ad spend.',
          'ROAS = Revenue attributed to ads / Ad spend',
        ],
      },
    ],
    related: ['does-cac-by-channel-include-salaries', 'is-marketing-sourced-pipeline-the-same-as-marketing-influenced'],
    pages: [ROAS, CAC_BY_CHANNEL],
  },
  {
    slug: 'is-email-open-rate-calculated-on-emails-sent',
    topic: 'Marketing',
    question: 'Is email open rate calculated on emails sent?',
    alsoAsked: ['Does email open rate use sent or delivered emails?', 'Do repeat opens count in email open rate?'],
    word: 'No',
    answer: 'No. The GASP Standard divides unique opens by delivered emails, the emails sent less those that bounced, so Email Open Rate leaves bounces out.',
    rule: [
      { file: 'metrics/marketing.md', page: OPEN_RATE, sentences: [DELIVERED, 'Email Open Rate = Unique opens / Delivered emails × 100'] },
    ],
    related: ['is-email-click-rate-calculated-on-opens', 'does-email-bounce-rate-include-soft-bounces'],
    pages: [OPEN_RATE, CLICK_RATE, BOUNCE_RATE],
  },
  {
    slug: 'is-email-click-rate-calculated-on-opens',
    topic: 'Marketing',
    question: 'Is email click rate calculated on opens?',
    alsoAsked: ['Is click-through rate clicks over opens or clicks over delivered emails?', 'What is the difference between click rate and click-to-open rate?'],
    word: 'No',
    answer: 'No. The GASP Standard divides unique clicks by delivered emails for Email Click Rate and reports clicks over opens as Email Click-to-Open Rate.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: CLICK_RATE,
        sentences: [
          'Email Click Rate = Unique clicks / Delivered emails × 100',
          'Some email tools give the name click-through rate (CTR) to this rate and others give it to clicks over opens. GASP calls this one Email Click Rate and reports clicks over opens as Email Click-to-Open Rate.',
        ],
      },
      { file: 'metrics/marketing.md', page: CLICK_TO_OPEN, sentences: ['Email Click-to-Open Rate = Unique clicks / Unique opens × 100'] },
    ],
    related: ['is-email-open-rate-calculated-on-emails-sent', 'does-email-bounce-rate-include-soft-bounces'],
    pages: [CLICK_RATE, CLICK_TO_OPEN, OPEN_RATE],
  },
  {
    slug: 'does-email-bounce-rate-include-soft-bounces',
    topic: 'Marketing',
    question: 'Does email bounce rate include soft bounces?',
    alsoAsked: ['Is email bounce rate calculated on emails sent or delivered?', 'Is bounce rate hard bounces only?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts hard and soft bounces together in Email Bounce Rate, over emails sent, since a bounced email was never delivered.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: BOUNCE_RATE,
        sentences: [
          'The percentage of sent emails that the receiving server rejected, hard and soft bounces together.',
          'Email Bounce Rate = Bounced emails / Emails sent × 100',
          'The denominator is emails sent, since a bounced email was never delivered.',
        ],
      },
    ],
    related: ['is-email-open-rate-calculated-on-emails-sent', 'is-email-click-rate-calculated-on-opens'],
    pages: [BOUNCE_RATE, OPEN_RATE],
  },
  {
    slug: 'does-brand-awareness-include-aided-awareness',
    topic: 'Marketing',
    question: 'Does brand awareness include aided awareness?',
    alsoAsked: ['Is brand awareness aided or unaided?', 'Is share of search a measure of brand awareness?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts aided and unaided awareness together in the headline Brand Awareness figure and reports the unaided form apart.',
    rule: [
      {
        file: 'metrics/marketing.md',
        page: BRAND_AWARENESS,
        sentences: [
          'A respondent is aware when they name the brand with no prompt (unaided awareness) or recognise it in a list of brands (aided awareness). The headline figure counts both. The unaided form counts only the respondents who named the brand with no prompt, over the same respondents asked.',
          'Share of search, the searches for the brand as a share of the searches for every brand in its category, tracks awareness between surveys. It comes from a search tool and sits outside the formula.',
        ],
      },
    ],
    related: ['is-marketing-sourced-pipeline-the-same-as-marketing-influenced'],
    pages: [BRAND_AWARENESS, SHARE_OF_VOICE],
  },
  {
    slug: 'does-partner-influenced-revenue-include-partner-sourced-deals',
    topic: 'Partners',
    question: 'Does partner-influenced revenue include partner-sourced deals?',
    alsoAsked: ['What is the difference between partner-sourced and partner-influenced revenue?', 'Is partner-sourced revenue part of partner-influenced revenue?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts every closed deal with a partner involved in Partner-Influenced Revenue, the deals partners sourced included.',
    rule: [
      { file: 'metrics/partnerships.md', page: PARTNER_SOURCED, sentences: ['Revenue from deals originated by partners.'] },
      { file: 'metrics/partnerships.md', page: PARTNER_INFLUENCED, sentences: ['Revenue from deals where partners were involved (but may not have originated).'] },
      { file: 'metrics/partnerships.md', page: AVERAGE_PARTNER_REVENUE, sentences: [INFLUENCED_INCLUDES_SOURCED] },
    ],
    related: ['is-channel-revenue-percentage-based-on-partner-influenced-revenue', 'is-marketing-sourced-pipeline-the-same-as-marketing-influenced'],
    pages: [PARTNER_INFLUENCED, PARTNER_SOURCED, AVERAGE_PARTNER_REVENUE, PARTNER],
  },
  {
    slug: 'is-channel-revenue-percentage-based-on-partner-influenced-revenue',
    topic: 'Partners',
    question: 'Is channel revenue percentage based on partner-influenced revenue?',
    alsoAsked: ['How is channel revenue percentage calculated?', 'Does channel revenue share count deals partners only influenced?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Channel Revenue Percentage as partner-sourced revenue over total recognised (GAAP) revenue, leaving influenced deals out.',
    rule: [
      {
        file: 'metrics/partnerships.md',
        page: CHANNEL_SHARE,
        sentences: [
          'Partner-sourced revenue as a percentage of total recognised (GAAP) revenue.',
          'Channel % = Partner-sourced revenue / Total revenue × 100',
        ],
      },
    ],
    related: ['does-partner-influenced-revenue-include-partner-sourced-deals', 'is-arr-the-same-as-revenue'],
    pages: [CHANNEL_SHARE, PARTNER_SOURCED, PARTNER_INFLUENCED],
  },
  {
    slug: 'does-partner-churn-count-partners-recruited-in-the-period',
    topic: 'Partners',
    question: 'Does partner churn rate count partners recruited in the period?',
    alsoAsked: ['Is partner churn measured against partners active at the start?', 'Can partner churn rate be over 100%?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Partner Churn Rate against partners active on the first day of the period, so a partner activated and lost inside it stays out.',
    rule: [
      {
        file: 'metrics/partnerships.md',
        page: PARTNER_CHURN,
        sentences: [
          'The percentage of partners active at period start who left the programme in the period.',
          'The partners active on the first day of the period. A partner counts when they were active on that day and their churn date falls in the period, so the rate stays between 0% and 100%. A partner activated inside the period who leaves in it sits outside this rate.',
        ],
      },
    ],
    related: ['is-churn-rate-measured-against-customers-at-the-start', 'does-a-partner-need-a-closed-deal-to-count-as-active'],
    pages: [PARTNER_CHURN, ACTIVE_PARTNERS, PARTNER],
  },
  {
    slug: 'does-a-partner-need-a-closed-deal-to-count-as-active',
    topic: 'Partners',
    question: 'Does a partner need a closed deal to count as active?',
    alsoAsked: ['What counts as an active partner?', 'How is an active partner defined?'],
    word: 'No',
    answer: 'No. Under the GASP Standard any activity in the trailing 12 months makes a partner active: a deal registered, a certification kept or a threshold met.',
    rule: [
      {
        file: 'metrics/partnerships.md',
        page: ACTIVE_PARTNERS,
        sentences: [
          'Active Partners = Partners with activity in trailing 12 months',
          'Activity: Deals registered, deals closed, certifications maintained or engagement threshold met.',
        ],
      },
      {
        file: 'metrics/partnerships.md',
        page: PARTNER_ACTIVATION,
        sentences: ['A recruited partner becomes active once productive: a first deal registered or closed, or the engagement threshold met.'],
      },
    ],
    related: ['does-partner-churn-count-partners-recruited-in-the-period', 'is-partner-sales-cycle-measured-from-deal-registration'],
    pages: [ACTIVE_PARTNERS, PARTNER_ACTIVATION, PARTNER],
  },
  {
    slug: 'is-partner-sales-cycle-measured-from-deal-registration',
    topic: 'Partners',
    question: 'Is partner sales cycle measured from deal registration?',
    alsoAsked: ['When does the partner sales cycle start?', 'Is partner sales cycle a median or an average?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard measures Partner Sales Cycle from the day a partner registers the deal to its close, as a median over deals won in the period.',
    rule: [
      {
        file: 'metrics/partnerships.md',
        page: PARTNER_SALES_CYCLE,
        sentences: [
          'Median sales cycle for registered partner deals that closed won in the period, from registration to close.',
          'Partner Sales Cycle = Median of (Close date - Registration date) for partner deals',
        ],
      },
      {
        file: 'definitions.md',
        page: DEAL_REGISTRATION,
        sentences: ["A partner's claim on an opportunity it brought, followed from the day it is registered to the close of the opportunity."],
      },
    ],
    related: ['is-sales-cycle-measured-from-lead-creation', 'does-a-partner-need-a-closed-deal-to-count-as-active'],
    pages: [PARTNER_SALES_CYCLE, SALES_CYCLE, DEAL_REGISTRATION],
  },
];

/**
 * Rulings on the delivery departments: product, customer success, support,
 * onboarding, engineering, people and professional services. They sit under
 * the existing topics nearest to them.
 * The shape is in ./types.ts and the tests are test/rulings.test.ts.
 */
import type { PageRef, Ruling } from './types.js';

const MAU: PageRef = { metric: ['Product', 'monthly-active-users-mau'] };
const WAU: PageRef = { metric: ['Product', 'weekly-active-users-wau'] };
const STICKINESS: PageRef = { metric: ['Product', 'daumau-ratio-stickiness'] };
const FEATURE_ADOPTION: PageRef = { metric: ['Product', 'feature-adoption-rate'] };
const CORE_FEATURE_ADOPTION: PageRef = { metric: ['Product', 'core-feature-adoption'] };
const DAY_N: PageRef = { metric: ['Product', 'user-retention-day-n'] };
const COHORT_RETENTION: PageRef = { metric: ['Product', 'cohort-retention'] };
const EXPANSION_RATE: PageRef = { metric: ['Customer Success', 'expansion-revenue-rate'] };
const LICENCE_UTILISATION: PageRef = { metric: ['Customer Success', 'license-utilization'] };
const FCR: PageRef = { metric: ['Support', 'first-contact-resolution-fcr'] };
const REOPEN_RATE: PageRef = { metric: ['Support', 'reopen-rate'] };
const SELF_SERVICE: PageRef = { metric: ['Support', 'self-service-rate-ticket-deflection'] };
const TICKET_VOLUME: PageRef = { metric: ['Support', 'ticket-volume'] };
const TTFV: PageRef = { metric: ['Onboarding', 'time-to-first-value-ttfv'] };
const GO_LIVE: PageRef = { metric: ['Onboarding', 'time-to-go-live'] };
const UPTIME: PageRef = { metric: ['Engineering', 'uptime-availability'] };
const SLA_ADHERENCE: PageRef = { metric: ['Engineering', 'sla-adherence'] };
const ERROR_RATE: PageRef = { metric: ['Engineering', 'error-rate'] };
const LATENCY: PageRef = { metric: ['Engineering', 'latency-response-time'] };
const MTTD: PageRef = { metric: ['Engineering', 'mean-time-to-detect-mttd'] };
const MTTR_RESOLVE: PageRef = { metric: ['Engineering', 'mean-time-to-resolve-mttr'] };
const MTTR_RECOVERY: PageRef = { metric: ['Engineering', 'mean-time-to-recovery-mttr'] };
const LEAD_TIME: PageRef = { metric: ['Engineering', 'lead-time-for-changes'] };
const DEPLOYMENT_FREQUENCY: PageRef = { metric: ['Engineering', 'deployment-frequency'] };
const HEADCOUNT: PageRef = { metric: ['People', 'total-headcount'] };
const TURNOVER: PageRef = { metric: ['People', 'employee-turnover-rate'] };
const VOLUNTARY: PageRef = { metric: ['People', 'voluntary-turnover-rate'] };
const INVOLUNTARY: PageRef = { metric: ['People', 'involuntary-turnover-rate'] };
const REGRETTABLE: PageRef = { metric: ['People', 'regrettable-turnover'] };
const TIME_TO_FILL: PageRef = { metric: ['People', 'time-to-fill'] };
const TIME_TO_HIRE: PageRef = { metric: ['People', 'time-to-hire'] };
const BILLABLE_UTILISATION: PageRef = { metric: ['Professional Services', 'billable-utilization'] };
const TOTAL_UTILISATION: PageRef = { metric: ['Professional Services', 'total-utilization'] };

// The sentences of the turnover entries, quoted by several rulings.
const TURNOVER_DEFINITION = 'Percentage of employees who left in a period.';
const TURNOVER_FORMULA = 'Turnover Rate = Employees departed / Average headcount × 100';
const BILLABLE_FORMULA = 'Billable Utilization = Billable hours / Available hours × 100';

export const DELIVERY: Ruling[] = [
  {
    slug: 'is-mau-measured-over-a-calendar-month',
    topic: 'Product, support and satisfaction',
    question: 'Is MAU measured over a calendar month?',
    alsoAsked: ['Is monthly active users 30 days or a calendar month?', 'Does MAU use a rolling 30-day window?'],
    word: 'No',
    answer: 'No. The GASP Standard counts Monthly Active Users (MAU) over a 30-day period, with Weekly Active Users (WAU) over 7 days on the same rule.',
    rule: [
      {
        file: 'metrics/product.md',
        page: MAU,
        sentences: [
          'Unique users who performed a meaningful action in the product within a 30-day period.',
          'MAU = Count of unique users with qualifying activity in 30-day period',
        ],
      },
      { file: 'metrics/product.md', page: WAU, sentences: ['WAU = Count of unique users with qualifying activity in 7-day period'] },
    ],
    related: ['does-dau-count-a-user-who-only-logged-in', 'is-feature-adoption-rate-measured-against-all-users'],
    pages: [MAU, WAU, STICKINESS, { definition: 'dau-wau-mau' }, { definition: 'active-user' }],
  },
  {
    slug: 'is-feature-adoption-rate-measured-against-all-users',
    topic: 'Product, support and satisfaction',
    question: 'Is feature adoption rate measured against all users?',
    alsoAsked: ['What is the denominator of feature adoption rate?', 'Does feature adoption count inactive users?'],
    word: 'No',
    answer: 'No. The GASP Standard divides the users of a feature by the active users in the period, so inactive users stay out of Feature Adoption Rate.',
    rule: [
      {
        file: 'metrics/product.md',
        page: FEATURE_ADOPTION,
        sentences: ['Percentage of active users who used a specific feature in the period.', 'Feature Adoption = Users using feature / Total active users × 100'],
      },
      { file: 'metrics/product.md', page: CORE_FEATURE_ADOPTION, sentences: ['Core Feature Adoption = Users using all core features / Total active users × 100'] },
    ],
    related: ['is-mau-measured-over-a-calendar-month', 'is-licence-utilisation-based-on-active-users'],
    pages: [FEATURE_ADOPTION, CORE_FEATURE_ADOPTION, { definition: 'feature-adoption' }],
  },
  {
    slug: 'does-day-30-retention-count-users-active-after-day-30',
    topic: 'Product, support and satisfaction',
    question: 'Does day 30 retention count users active after day 30?',
    alsoAsked: ['Is day N retention bounded or unbounded?', 'Does day 30 retention mean active on or after day 30?'],
    word: 'No',
    answer: 'No. The GASP Standard counts a user in Day N retention when they are active on day N itself, so Day 30 counts users active on day 30 after signup.',
    rule: [
      {
        file: 'metrics/product.md',
        page: DAY_N,
        sentences: [
          'Percentage of users who return on day N after signup.',
          'Day N Retention = Users active on day N / Users who signed up N days ago × 100',
          'The canonical formula reports Day 30 for users who signed up in the period.',
        ],
      },
    ],
    related: ['is-mau-measured-over-a-calendar-month', 'is-trial-conversion-counted-by-start-date'],
    pages: [DAY_N, COHORT_RETENTION, { definition: 'active-user' }],
  },
  {
    slug: 'does-a-reopened-ticket-count-as-first-contact-resolution',
    topic: 'Product, support and satisfaction',
    question: 'Does a reopened ticket count as first contact resolution?',
    alsoAsked: ['Does a ticket that needed a follow-up count in FCR?', 'Is a reopened ticket a new ticket?'],
    word: 'No',
    answer: 'No. The GASP Standard counts a ticket in First Contact Resolution (FCR) only when it was resolved without reopening or follow-up.',
    rule: [
      {
        file: 'metrics/support.md',
        page: FCR,
        sentences: ['Percentage of tickets resolved in a single interaction.', 'FCR = Tickets resolved without reopening or follow-up / Total tickets × 100'],
      },
      { file: 'definitions.md', page: { definition: 'ticket' }, sentences: ['A ticket that is reopened stays one ticket.'] },
    ],
    related: ['do-help-centre-views-count-as-ticket-deflection', 'is-first-response-time-an-average'],
    pages: [FCR, REOPEN_RATE, TICKET_VOLUME, { definition: 'ticket' }],
  },
  {
    slug: 'do-help-centre-views-count-as-ticket-deflection',
    topic: 'Product, support and satisfaction',
    question: 'Do help centre views count as ticket deflection?',
    alsoAsked: ['Is self-service rate based on knowledge base page views?', 'How is ticket deflection measured?'],
    word: 'No',
    answer: 'No. The GASP Standard counts a deflection as a help centre or chatbot session that ended without a ticket. Raw page views overstate the Self-Service Rate.',
    rule: [
      {
        file: 'metrics/support.md',
        page: SELF_SERVICE,
        sentences: [
          'Self-Service Rate = Self-service resolutions / (Self-service + Tickets) × 100',
          'Self-service resolutions are deflections: help centre or chatbot sessions that ended without a ticket. Raw help centre views overstate the rate.',
        ],
      },
    ],
    related: ['does-a-reopened-ticket-count-as-first-contact-resolution', 'does-first-response-time-count-an-automated-reply'],
    pages: [SELF_SERVICE, TICKET_VOLUME, { definition: 'knowledge-article' }],
  },
  {
    slug: 'does-expansion-rate-include-new-customers',
    topic: 'Retention and customers',
    question: 'Does expansion revenue rate include new customers?',
    alsoAsked: ['Does expansion rate count upgrades by customers who joined in the period?', 'Is expansion rate measured on a cohort?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Expansion Revenue Rate over the customers active on the first day of the period, so a customer who joins later stays out.',
    rule: [
      {
        file: 'metrics/customer-success.md',
        page: EXPANSION_RATE,
        sentences: [
          'Expansion Rate = Expansion MRR / Beginning MRR × 100',
          'The customers active on the first day of the period, the same cohort NRR and GRR follow.',
          'Expansion by a customer who joins inside the period appears in Expansion MRR and sits outside this rate.',
        ],
      },
    ],
    related: ['does-nrr-include-new-customers', 'does-nrr-include-cross-sell'],
    pages: [EXPANSION_RATE, { metric: ['Core', 'expansion-mrr'] }, { metric: ['Core', 'net-revenue-retention-nrr'] }],
  },
  {
    slug: 'is-licence-utilisation-based-on-active-users',
    topic: 'Retention and customers',
    question: 'Is licence utilisation based on active users?',
    alsoAsked: ['Is seat utilisation assigned seats or active users?', 'How is licence utilisation calculated?'],
    word: 'No',
    answer: 'No. The GASP Standard measures licence utilisation as seats assigned over seats purchased, across the licences active at period end.',
    rule: [
      {
        file: 'metrics/customer-success.md',
        page: LICENCE_UTILISATION,
        sentences: [
          'The share of purchased seats that are assigned to a user, across active licenses at period end.',
          'License Utilization = Seats assigned / Seats purchased × 100',
        ],
      },
    ],
    related: ['is-feature-adoption-rate-measured-against-all-users', 'does-expansion-rate-include-new-customers'],
    pages: [LICENCE_UTILISATION, { definition: 'license-entitlement-access-quota' }],
  },
  {
    slug: 'does-time-to-first-value-start-at-kickoff',
    topic: 'Product, support and satisfaction',
    question: 'Does time to first value start at kickoff?',
    alsoAsked: ['When does the time to value clock start?', 'Is time to go-live measured from kickoff or contract start?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Time to First Value (TTFV) from contract start to the first value milestone, as the median across customers.',
    rule: [
      {
        file: 'metrics/onboarding.md',
        page: TTFV,
        sentences: [
          "Time from contract start to the customer's first meaningful value milestone.",
          'TTFV = Median of (First value milestone date - Contract start date)',
        ],
      },
      { file: 'metrics/onboarding.md', page: GO_LIVE, sentences: ['Time to Go-Live = Median of (Go-live date - Contract start date)'] },
      { file: 'definitions.md', page: { definition: 'ttfv-time-to-first-value' }, sentences: ['Time from contract start to achieving first meaningful value.'] },
    ],
    related: ['is-trial-conversion-counted-by-start-date', 'does-day-30-retention-count-users-active-after-day-30'],
    pages: [TTFV, GO_LIVE, { definition: 'ttfv-time-to-first-value' }],
  },
  {
    slug: 'does-uptime-exclude-scheduled-maintenance',
    topic: 'Reliability and engineering',
    question: 'Does uptime exclude scheduled maintenance?',
    alsoAsked: ['Does planned downtime count against uptime?', 'Should maintenance windows be excluded from availability?'],
    word: 'No',
    answer: 'No. The GASP Standard counts scheduled maintenance as downtime in Uptime and lists leaving it out as a common mistake, since customers see the same outage.',
    rule: [
      {
        file: 'metrics/engineering.md',
        page: UPTIME,
        sentences: [
          'The percentage of time the service is operational.',
          'Uptime = (Total time - Downtime) / Total time × 100',
        ],
      },
      { file: 'metrics/engineering.md', page: UPTIME, sentences: [`Excluding "scheduled maintenance" (customers don't care why it's down)`], label: 'Common mistakes' },
    ],
    related: ['is-mttr-measured-from-detection', 'does-error-rate-include-4xx-errors'],
    pages: [UPTIME, SLA_ADHERENCE, { definition: 'uptime-availability' }, { definition: 'sla-service-level-agreement' }],
  },
  {
    slug: 'is-mttr-measured-from-detection',
    topic: 'Reliability and engineering',
    question: 'Is MTTR measured from detection?',
    alsoAsked: ['Does mean time to resolve start when the alert fires?', 'Does MTTR start at incident start or detection?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Mean Time to Resolve (MTTR) from incident start to resolution, so the time to detect the incident sits inside it.',
    rule: [
      {
        file: 'metrics/engineering.md',
        page: MTTR_RESOLVE,
        sentences: ['Time from incident start to resolution.', 'MTTR = Average of (Resolution time - Incident start time)'],
      },
      { file: 'metrics/engineering.md', page: MTTD, sentences: ['MTTD = Average of (Detection time - Incident start time)'] },
      { file: 'definitions.md', page: { definition: 'mttr-mean-time-to-resolve' }, sentences: ['Average time from incident start to resolution.'] },
    ],
    related: ['is-mean-time-to-resolve-the-same-as-mean-time-to-recovery', 'does-uptime-exclude-scheduled-maintenance'],
    pages: [MTTR_RESOLVE, MTTD, { definition: 'mttr-mean-time-to-resolve' }, { definition: 'incident' }],
  },
  {
    slug: 'is-mean-time-to-resolve-the-same-as-mean-time-to-recovery',
    topic: 'Reliability and engineering',
    question: 'Is mean time to resolve the same as mean time to recovery?',
    alsoAsked: ['Does MTTR stand for mean time to resolve or mean time to recovery?', 'Is the DORA MTTR the same as incident MTTR?'],
    word: 'No',
    answer: 'No. The GASP Standard runs Mean Time to Resolve from incident start to resolution and the DORA Mean Time to Recovery from failure to service restored.',
    rule: [
      { file: 'metrics/engineering.md', page: MTTR_RESOLVE, sentences: ['Time from incident start to resolution.'] },
      {
        file: 'metrics/engineering.md',
        page: MTTR_RECOVERY,
        sentences: ['Time to restore service after a failure.', 'MTTR = Average of (Recovery time - Failure time)'],
      },
      {
        file: 'definitions.md',
        page: { definition: 'mttr-mean-time-to-resolve' },
        sentences: ['Distinct from: Mean Time to Recovery, the DORA measure from failure to service restored, which shares the abbreviation.'],
      },
    ],
    related: ['is-mttr-measured-from-detection', 'is-lead-time-for-changes-measured-from-ticket-creation'],
    pages: [MTTR_RESOLVE, MTTR_RECOVERY, { definition: 'mttr-mean-time-to-resolve' }],
  },
  {
    slug: 'is-latency-reported-as-an-average',
    topic: 'Reliability and engineering',
    question: 'Is latency reported as an average?',
    alsoAsked: ['Should response time be reported as P95 or average?', 'Which latency percentile is the standard?'],
    word: 'No',
    answer: 'No. The GASP Standard reports latency as the 95th percentile response time (P95), with P50 and P99 as variants, since an average hides the slow tail.',
    rule: [
      {
        file: 'metrics/engineering.md',
        page: LATENCY,
        sentences: ["GASP's canonical latency is P95, with P50 and P99 as variants. Report percentiles rather than averages, which hide tail latency."],
      },
    ],
    related: ['is-first-response-time-an-average', 'does-error-rate-include-4xx-errors'],
    pages: [LATENCY],
  },
  {
    slug: 'does-error-rate-include-4xx-errors',
    topic: 'Reliability and engineering',
    question: 'Does error rate include 4xx errors?',
    alsoAsked: ['Do client errors count in the error rate?', 'Is error rate based on 5xx responses?'],
    word: 'No',
    answer: 'No. The GASP Standard computes Error Rate as 5xx error responses over total requests, so client errors in the 4xx range stay out.',
    rule: [
      {
        file: 'metrics/engineering.md',
        page: ERROR_RATE,
        sentences: ['Percentage of requests that result in errors.', 'Error Rate = Error responses (5xx) / Total requests × 100'],
      },
    ],
    related: ['is-latency-reported-as-an-average', 'does-uptime-exclude-scheduled-maintenance'],
    pages: [ERROR_RATE, { metric: ['Product', 'error-rate-user-facing'] }, { definition: 'error-rate' }],
  },
  {
    slug: 'is-lead-time-for-changes-measured-from-ticket-creation',
    topic: 'Reliability and engineering',
    question: 'Is lead time for changes measured from ticket creation?',
    alsoAsked: ['When does DORA lead time for changes start?', 'Is lead time for changes an average?'],
    word: 'No',
    answer: 'No. The GASP Standard measures Lead Time for Changes from code commit to production deployment and reports the median.',
    rule: [
      {
        file: 'metrics/engineering.md',
        page: LEAD_TIME,
        sentences: ['Time from code commit to production deployment.', 'Lead Time = Median of (Deploy time - Commit time)'],
      },
      { file: 'definitions.md', page: { definition: 'lead-time-for-changes' }, sentences: ['Time from code commit to production deployment.'] },
    ],
    related: ['is-mean-time-to-resolve-the-same-as-mean-time-to-recovery'],
    pages: [LEAD_TIME, DEPLOYMENT_FREQUENCY, { definition: 'lead-time-for-changes' }, { definition: 'deployment' }],
  },
  {
    slug: 'does-headcount-include-contractors',
    topic: 'People and hiring',
    question: 'Does headcount include contractors?',
    alsoAsked: ['Do part-time employees count in headcount?', 'Should contractors be counted in total headcount?'],
    word: 'No',
    answer: 'No. The GASP Standard counts full-time and part-time employees active at period end in Total Headcount and tracks contractors separately.',
    rule: [
      {
        file: 'metrics/people.md',
        page: HEADCOUNT,
        sentences: ['Total number of active employees at the end of the period.', 'Include: Full-time, part-time employees', 'Exclude: Contractors (track separately)'],
      },
      { file: 'definitions.md', page: { definition: 'employee' }, sentences: ['Headcount counts the employees whose status is active on the day.'] },
    ],
    related: ['does-employee-turnover-include-involuntary-leavers', 'is-employee-turnover-calculated-on-average-headcount'],
    pages: [HEADCOUNT, { definition: 'employee' }],
  },
  {
    slug: 'does-employee-turnover-include-involuntary-leavers',
    topic: 'People and hiring',
    question: 'Does employee turnover include involuntary leavers?',
    alsoAsked: ['Do layoffs count in employee turnover rate?', 'Does turnover rate include terminations?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard counts every employee who left in Employee Turnover Rate and reports voluntary and involuntary turnover as rates of their own.',
    rule: [
      { file: 'metrics/people.md', page: TURNOVER, sentences: [TURNOVER_DEFINITION, TURNOVER_FORMULA] },
      { file: 'metrics/people.md', page: VOLUNTARY, sentences: ['Turnover due to employee choice (resignations).'] },
      { file: 'metrics/people.md', page: INVOLUNTARY, sentences: ['Turnover due to company decision (terminations, layoffs).'] },
    ],
    related: ['does-regrettable-turnover-include-layoffs', 'is-employee-turnover-calculated-on-average-headcount'],
    pages: [TURNOVER, VOLUNTARY, INVOLUNTARY],
  },
  {
    slug: 'is-employee-turnover-calculated-on-average-headcount',
    topic: 'People and hiring',
    question: 'Is employee turnover calculated on average headcount?',
    alsoAsked: ['Is turnover rate divided by starting headcount?', 'What is the denominator of employee turnover rate?'],
    word: 'Yes',
    answer: 'Yes. The GASP Standard divides the employees who left by average headcount for Employee Turnover Rate and annualises the rate for comparison.',
    rule: [
      { file: 'metrics/people.md', page: TURNOVER, sentences: [TURNOVER_FORMULA, 'Calculate monthly or annually. Annualise for comparability.'] },
      { file: 'metrics/people.md', page: VOLUNTARY, sentences: ['Voluntary Turnover = Voluntary departures / Average headcount × 100'] },
    ],
    related: ['does-employee-turnover-include-involuntary-leavers', 'does-headcount-include-contractors'],
    pages: [TURNOVER, VOLUNTARY, INVOLUNTARY, HEADCOUNT],
  },
  {
    slug: 'does-regrettable-turnover-include-layoffs',
    topic: 'People and hiring',
    question: 'Does regrettable turnover include layoffs?',
    alsoAsked: ['Is regrettable attrition only voluntary departures?', 'What is the denominator of regrettable turnover?'],
    word: 'No',
    answer: 'No. The GASP Standard counts voluntary departures of high performers in Regrettable Turnover, over the high performers employed at the start of the period.',
    rule: [
      {
        file: 'metrics/people.md',
        page: REGRETTABLE,
        sentences: [
          'Voluntary departures of high performers, as a share of the high performers employed at the start of the period.',
          'Regrettable Turnover = High performer departures / Total high performers × 100',
        ],
      },
    ],
    related: ['does-employee-turnover-include-involuntary-leavers'],
    pages: [REGRETTABLE, VOLUNTARY, TURNOVER],
  },
  {
    slug: 'is-time-to-fill-the-same-as-time-to-hire',
    topic: 'People and hiring',
    question: 'Is time to fill the same as time to hire?',
    alsoAsked: ['What is the difference between time to fill and time to hire?', 'When does time to hire start?'],
    word: 'No',
    answer: 'No. The GASP Standard runs Time to Fill from the requisition opening to an accepted offer and Time to Hire from the application to the start date.',
    rule: [
      {
        file: 'metrics/people.md',
        page: TIME_TO_FILL,
        sentences: ['Days from a requisition opening to it being filled with an accepted offer, for requisitions filled in the period.'],
      },
      {
        file: 'metrics/people.md',
        page: TIME_TO_HIRE,
        sentences: [
          "Days from the hired employee's application to their start date, for employees hired in the period.",
          'Time to Hire = Average of (Start date - Application date)',
        ],
      },
    ],
    related: ['does-headcount-include-contractors'],
    pages: [TIME_TO_FILL, TIME_TO_HIRE, { definition: 'requisition' }],
  },
  {
    slug: 'does-billable-utilisation-include-internal-projects',
    topic: 'Margin and efficiency',
    question: 'Does billable utilisation include internal projects?',
    alsoAsked: ['Do holidays count as available hours in utilisation?', 'Is pre-sales time billable utilisation?'],
    word: 'No',
    answer: 'No. The GASP Standard counts internal projects, training and pre-sales in Total Utilisation and only billable hours in Billable Utilisation.',
    rule: [
      {
        file: 'metrics/professional-services.md',
        page: BILLABLE_UTILISATION,
        sentences: [BILLABLE_FORMULA, 'Available hours: Total work hours minus PTO, holidays, company meetings.'],
      },
      {
        file: 'metrics/professional-services.md',
        page: TOTAL_UTILISATION,
        sentences: ['Total Utilization = (Billable + Non-billable productive hours) / Available hours × 100', 'Non-billable productive: Training, pre-sales, internal projects.'],
      },
    ],
    related: ['does-headcount-include-contractors'],
    pages: [BILLABLE_UTILISATION, TOTAL_UTILISATION, { definition: 'project' }],
  },
];

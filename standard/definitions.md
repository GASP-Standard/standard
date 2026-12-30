# Canonical Definitions

Single source of truth for all terms used in the GASP Standard.

For a metric, the canonical definition is the metric page each entry links to; for every other shared term, this page is the authority and the departmental files link here.

---

## Foundational Entities

The SaaS data model is built on a three-level hierarchy. All metrics must be understood in context of which level they measure.

### Customer (Account, Organisation)
A distinct billing entity with one or more subscriptions. The "who" of your business relationship.
- **Attributes:** Legal entity, billing contact, payment methods, contract terms
- **Key metrics at this level:** Logo Churn Rate, LTV, ARPA, NPS
- **Industry equivalents:** Account (Stripe, Zuora, Salesforce), Organisation (many B2B tools)
- **Also called:** Organization

### Subscription (Contract, Agreement)
A billable agreement between a customer and your product, with defined terms, pricing and status. The "what and when" of the relationship.
- **Attributes:** Plan/tier, term (monthly/annual/multi-year), status, billing schedule, whether it renews
- **Key metrics at this level:** MRR, ARR, Churned MRR, Revenue Churn Rate
- **Industry equivalents:** Subscription (Stripe, Chargebee), Contract (Salesforce CPQ)

### Licence (Entitlement, Access, Quota)
A specific capability, quantity or configuration granted by a subscription. The "how much" of the relationship.
- **Types:**
  - **Feature Gates.** Binary access (on/off): SSO, API access, advanced analytics
  - **Quantity Limits.** Numeric caps: seats, storage, API calls
  - **Configuration.** Behavioural parameters: data retention, SLA tier
- **Key metrics at this level:** Licence Utilisation, Feature Adoption Rate, Core Feature Adoption
- **Also called:** License
- **Industry equivalents:** Entitlements (Stripe), Licences (Salesforce, Microsoft), Rate Plan Charges (Zuora)

### Hierarchy Principles
1. **Customers own subscriptions, not the reverse.** A customer churns when *all* their subscriptions end.
2. **MRR lives at the subscription level.** Expansion and contraction are measured by subscription changes.
3. **Licences are derived from subscriptions.** The subscription is the source of truth; licences are computed.
4. **Metrics must specify their level.** "Churn rate" is ambiguous. Specify logo churn (customer), MRR churn (subscription) or seat churn (licence).

---

## Revenue Terms

### MRR (Monthly Recurring Revenue)
The total predictable revenue from active subscriptions, normalised to a monthly value.
- **Canonical definition:** [Core Metrics](metrics/core.md#mrr-monthly-recurring-revenue)
- **Used in:** Core, Finance, Customer Success

### ARR (Annual Recurring Revenue)
MRR × 12. The annualised value of recurring revenue.
- **The abbreviation:** An annualised run rate is often called ARR too. It is [Run-Rate Revenue](#run-rate-revenue), a different measure
- **Canonical definition:** [Core Metrics](metrics/core.md#arr-annual-recurring-revenue)
- **Used in:** Core, Finance, Sales, Customer Success, People

### New MRR
MRR added from newly acquired customers in the period.
- **Canonical definition:** [Core Metrics](metrics/core.md#new-mrr)
- **Used in:** Core, Sales

### Expansion MRR
Additional MRR from existing customers (upgrades, add-ons, seat increases, price increases).
- **Canonical definition:** [Core Metrics](metrics/core.md#expansion-mrr)
- **Used in:** Core, Customer Success

### Churned MRR
MRR lost from customers who cancelled.
- **Canonical definition:** [Core Metrics](metrics/core.md#churned-mrr)
- **Used in:** Core, Customer Success

### Contraction MRR
MRR reduction from existing customers who remain customers (downgrades, removed seats, price cuts, discounts).
- **Canonical definition:** [Core Metrics](metrics/core.md#contraction-mrr)
- **Used in:** Core, Customer Success

### Carry MRR
MRR from existing customers that renewed unchanged. No expansion, contraction or churn.
- **Formula:** Beginning MRR − Churned MRR − Contraction MRR
- **Canonical definition:** [Core Metrics](metrics/core.md#carry-mrr)
- **Used in:** Core

### Net New MRR
The net change in MRR after all movements.
- **Formula:** New MRR + Expansion MRR + Reactivation MRR - Churned MRR - Contraction MRR
- **Canonical definition:** [Core Metrics](metrics/core.md#net-new-mrr)
- **Used in:** Core

### Fixed-Term Revenue
Revenue from product access sold for under 12 months with no renewal: a six-month project, a paid pilot, a short add-on with no renewal of its own. It is reported on a line of its own beside MRR.
- **The test:** A subscription counts in MRR and ARR when its contract runs 12 months or more or when a shorter one renews. A contract renews when it carries a renewal provision or follows an earlier term with no break in access
- **Outside:** MRR, ARR, CARR, NRR, GRR and the churn rates. Its end is neither churn nor contraction
- **In the data:** No row in the `subscription` dataset and no Revenue_Event. Recognised under the `revenue_type` `fixed_term`. Its contract event carries `tcv` and no `acv`, so it counts in Bookings
- **Distinct from:** A contract of 12 months or more with no renewal, which counts in MRR and is churn on the day it ends. Services Revenue, which is delivered work at any length
- **Canonical definition:** [Finance Metrics](metrics/finance.md#fixed-term-revenue)
- **Used in:** Core, Finance

### Run-Rate Revenue
The revenue of a recent period, most often a month or a quarter, multiplied up to a year. It counts all the revenue of that period, recurring or not, which makes it a different measure from ARR, whose abbreviation it often carries.
- **Also called:** Annualised Run Rate, Annualized Run Rate, Annual Run Rate, Revenue Run Rate, Annual Run-Rate Revenue
- **Beside ARR:** [ARR](#arr-annual-recurring-revenue) counts the subscriptions and commitments that pass the year-or-renewal test, as they stand on one day. Run-rate revenue takes the revenue a period recognised, which also holds usage no commitment covers, fixed-term revenue, credits bought once and services
- **The period:** Companies annualise a month or a quarter and the two give different figures for the same company, so the period is stated beside the number
- **Reporting:** Reported under this name, apart from ARR. A company that wants usage beside its recurring revenue reports [ARR Including Usage Run-Rate](metrics/finance.md#arr-including-usage-run-rate)
- **Canonical definition:** [Core Metrics](metrics/core.md#arr-annual-recurring-revenue)
- **Used in:** Finance

### Revenue (GAAP)
Recognised revenue according to ASC 606 accounting standards.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#revenue-gaap)
- **Used in:** Finance, RevOps

### Bookings
Total contract value signed in a period.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#bookings)
- **Used in:** Finance, Sales

### ACV (Annual Contract Value)
The annualised value of a contract, normalising multi-year deals to a single year. When aggregated, represents average deal size on an annual basis.
- **Canonical definition:** [Sales Metrics](metrics/sales.md#acv-annual-contract-value)
- **Used in:** Sales, Finance

### TCV (Total Contract Value)
The full value of a contract over its whole term: every year of a multi-year agreement, with one-time fees and services. Each Contract_Event carries it as `tcv`.
- **Distinct from:** ACV (recurring value only, for one year), Bookings (the TCV signed in a period)
- **Canonical definition:** [CEL Contract_Event](cel.md#contract_event)
- **Used in:** Finance, Sales

### ARPA (Average Revenue Per Account)
Average monthly recurring revenue per customer account.
- **Formula:** MRR / Active Customers
- **Canonical definition:** [Core Metrics](metrics/core.md#arpa-average-revenue-per-account)
- **Used in:** Core (LTV, CAC Payback), Finance

### Consumption Revenue
Revenue earned as customers use the product: consumption drawn from a prepaid balance, billed as overage above a commitment or billed on demand with no commitment. A credit pack bought once and an automatic top-up count here as they are drawn down and stay out of MRR and ARR.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#consumption-revenue)
- **Used in:** Finance

### Usage Run-Rate (Usage ARR)
The consumption revenue no commitment covers, billed above a commitment, billed on demand or drawn from credits bought once, over the trailing three months, annualised. Added to ARR it gives ARR Including Usage Run-Rate without counting any usage twice.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#usage-run-rate)
- **Used in:** Finance

### Prepaid Credit Balance (Remaining Commitment)
The prepaid commitments and credits customers have paid for and not yet consumed or forfeited. In the accounts it sits inside deferred revenue.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#prepaid-credit-balance)
- **Used in:** Finance

### Credit Breakage
The prepaid balance forfeited at expiry in a period. The commercial fact behind breakage revenue, which the accounting standards recognise on their own timing.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#credit-breakage)
- **Used in:** Finance

---

## Retention Terms

### NRR (Net Revenue Retention)
Percentage of revenue retained from existing customers over a period, including expansion, contraction and churn. Two methods are widely used: cohort method (preferred) and formula method. GASP runs the formula method over the customers active at period start, which keeps new customers out as the cohort method does. Recommended: trailing 12 months, annualised if using shorter periods.
- **Canonical definition:** [Core Metrics](metrics/core.md#net-revenue-retention-nrr)
- **Used in:** Core, Customer Success
- **Adjusted variant:** Filter CEL events by [`change_nature`](cel.md#change-nature) to compute Adjusted NRR, which leaves temporary revenue out of the opening base and out of the movements.

### GRR (Gross Revenue Retention)
Percentage of revenue retained from existing customers, excluding expansion. Cannot exceed 100%. GASP uses the formula method over the customers active at period start; the cohort method is a labelled alternative. Usage above a commitment is Consumption Revenue and stays out.
- **Canonical definition:** [Core Metrics](metrics/core.md#gross-revenue-retention-grr)
- **Adjusted variant:** Filter CEL events by [`change_nature`](cel.md#change-nature) to compute Adjusted GRR, which leaves temporary revenue out of the opening base and out of the movements.
- **Used in:** Core, Customer Success

### Logo Churn Rate
Percentage of customers lost in a period.
- **Canonical definition:** [Core Metrics](metrics/core.md#logo-churn-rate-customer-churn)
- **Used in:** Core, Customer Success

### Revenue Churn Rate
Percentage of MRR lost to churn and contraction in a period. Gross (losses only, not netted against expansion).
- **Formula:** (Churned MRR + Contraction MRR) / Beginning MRR × 100
- **Canonical definition:** [Core Metrics](metrics/core.md#revenue-churn-rate)
- **Used in:** Core

### Renewal Rate
Percentage of contracts renewed at term.
- **Canonical definition:** [Customer Success Metrics](metrics/customer-success.md#renewal-rate)
- **Used in:** Customer Success, RevOps

### Consumption Net Revenue Retention
The consumption revenue of the customers active at period start over twelve months, divided by the same customers' consumption revenue over the twelve months before. A second basis beside NRR, reported as Consumption NRR rather than as NRR.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#consumption-net-revenue-retention)
- **Used in:** Finance

---

## Efficiency Terms

### CAC (Customer Acquisition Cost)
Total cost to acquire a new customer.
- **Canonical definition:** [Core Metrics](metrics/core.md#cac-customer-acquisition-cost)
- **Used in:** Core, Marketing, Finance

### Marketing CAC
Marketing-only portion of CAC (excludes sales costs).
- **Canonical definition:** [Marketing Metrics](metrics/marketing.md#marketing-cac)
- **Used in:** Marketing

### LTV (Customer Lifetime Value)
Total profit expected from a customer over their lifetime. Calculated with gross margin.
- **Formula:** (ARPA × Gross Margin) / Revenue Churn Rate
- **Canonical definition:** [Core Metrics](metrics/core.md#ltv-customer-lifetime-value)
- **Used in:** Core, Finance

### LTV:CAC Ratio
Ratio of customer lifetime value to acquisition cost.
- **Canonical definition:** [Core Metrics](metrics/core.md#ltvcac-ratio)
- **Used in:** Core, Finance

### CAC Payback Period
Time required to recover customer acquisition cost.
- **Canonical definition:** [Core Metrics](metrics/core.md#cac-payback-period)
- **Used in:** Core, Finance

### Gross Margin
Revenue minus cost of goods sold, as percentage of revenue.
- **Canonical definition:** [Core Metrics](metrics/core.md#gross-margin)
- **Used in:** Core, Finance

### Rule of 40
ARR Growth Rate (YoY %) + EBITDA Margin (%).
- **Canonical definition:** [Core Metrics](metrics/core.md#rule-of-40)
- **Used in:** Core, Finance

### Magic Number
Sales efficiency metric: QoQ ARR growth divided by prior quarter S&M spend.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#magic-number)
- **Used in:** Finance

### Burn Multiple
Capital efficiency metric: Net burn divided by net new ARR. Popularised by David Sacks.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#burn-multiple)
- **Used in:** Finance

---

## Customer Terms

### Customer
An entity (company/account) with a paid subscription.
- **Not:** Trial users, free tier users
- **A move to a free plan:** A customer who leaves every paid plan for a free plan is a churned customer from the day the paid plan ends and holds the `customer_status` `churned`
- **Fixed-term:** An account whose only paid contracts are [fixed-term revenue](#fixed-term-revenue) holds the `customer_status` `fixed_term`. It has no MRR, so it stays out of Total Customers and Logo Churn Rate until a contract that counts in MRR starts
- **Pay-as-you-go:** An account that buys usage with no subscription, on demand or as credit packs, holds the `customer_status` `pay_as_you_go`. It stays out of Total Customers and Logo Churn Rate and is followed by Consumption Net Revenue Retention
- **Counting:** One customer = one billing entity, regardless of users
- **In formulas:** Unless otherwise specified, "Customers" means Active Customers

### Active Customer
A customer in good standing at a point in time.
- **Criteria:** Not churned, not suspended. A customer with a payment overdue stays active while the invoice is collected and until the subscription is cancelled
- **Used for:** MRR counts, ARPA calculations, denominator in retention metrics

### User
An individual person using the product within a customer account.
- **Distinct from:** Customer (account level)

### Trial
An account evaluating the product for free for a set period before it decides to pay.
- **Outcomes:** converted (became a customer), expired (the period ended), cancelled (closed early)
- **Not:** A customer, until it converts; a proof of concept run by sales, which is an opportunity stage
- **Canonical definition:** [Product Metrics](metrics/product.md#trial-to-paid-conversion-rate)

### Active User
A user who performed a qualifying action in the defined period.
- **Canonical definition:** [Product Metrics](metrics/product.md#daily-active-users-dau)
- **Qualifying action:** Defined per product; must be intentional engagement

### Lead
A person or company that has expressed interest (form fill, signup, etc.) and is yet to be qualified as an opportunity.
- **Distinct from:** Contact (a named person at a customer account)
- **Canonical definition:** [Marketing Metrics](metrics/marketing.md#leads)

### MQL (Marketing Qualified Lead)
A lead meeting criteria indicating sales-readiness.
- **Canonical definition:** [Marketing Metrics](metrics/marketing.md#marketing-qualified-leads-mqls)

### SQL (Sales Qualified Lead)
An MQL accepted by sales as worth pursuing.
- **Canonical definition:** [Marketing Metrics](metrics/marketing.md#sales-qualified-leads-sqls)

### Opportunity
A qualified sales prospect in the pipeline.
- **Distinct from:** Lead, MQL, SQL (earlier funnel stages)

---

## Satisfaction Terms

### NPS (Net Promoter Score)
% Promoters (9-10 rating) minus % Detractors (0-6 rating).
- **Canonical definition:** [Core Metrics](metrics/core.md#nps-net-promoter-score)
- **Used in:** Core, Onboarding, Partnerships, Professional Services
- **Note:** Same formula everywhere, but measured for different populations (customers, project completions, partners)

### CSAT (Customer Satisfaction Score)
Percentage of positive ratings on satisfaction survey.
- **Canonical definition:** [Support Metrics](metrics/support.md#customer-satisfaction-score-csat)
- **Used in:** Support, Customer Success, Onboarding, Professional Services
- **Note:** Same formula, different contexts (ticket, relationship, project)

### CES (Customer Effort Score)
Average rating on ease of experience (typically 1-7 scale).
- **Canonical definition:** [Support Metrics](metrics/support.md#customer-effort-score-ces)
- **Used in:** Support

### Health Score
Composite score predicting likelihood of retention or churn.
- **Canonical definition:** [Customer Success Metrics](metrics/customer-success.md#customer-health-score)
- **Used in:** Customer Success, Product

---

## Time Terms

### Period
A defined time interval for measurement. Always specify:
- Daily
- Weekly
- Monthly (calendar month)
- Quarterly (calendar quarter)
- Annual (trailing 12 months or calendar year; specify which)

### Cohort
A group of customers/users defined by a shared characteristic, typically signup date.
- Example: "January 2026 cohort" = customers who signed up in January 2026

### Trailing / Rolling
A period ending at the current date.
- Example: "Trailing 12 months" = past 365 days from today

### YoY (Year over Year)
Comparison to same period in prior year.
- Example: "Q1 2026 vs Q1 2025"

### MoM (Month over Month)
Comparison to prior month.

### QoQ (Quarter over Quarter)
Comparison to prior quarter.

---

## Financial Terms

### COGS (Cost of Goods Sold)
Direct costs to deliver the product/service.
- **SaaS COGS includes:** Hosting, compute, payment processing and third-party service costs (the ATL `infrastructure` cost function)
- **SaaS COGS excludes:** Sales, marketing, R&D, G&A
- **Support and success cost:** Outside COGS in Gross Margin. Contribution margin, the Operating form of Gross Margin (GM-O), subtracts it

### Operating Expenses (Opex)
Costs of running the business (excluding COGS).
- **Categories:** S&M, R&D, G&A

### EBITDA
Earnings before interest, taxes, depreciation and amortisation.
- **Formula:** Net income + Interest + Taxes + Depreciation + Amortisation

### Burn Rate
Net cash consumed per month.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#cash-burn-rate)

### Runway
Months until cash runs out at current burn rate.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#cash-runway)

### DSO (Days Sales Outstanding)
The days of revenue held in accounts receivable at period end, an estimate of how long a sale takes to collect.
- **Canonical definition:** [RevOps Metrics](metrics/revops.md#days-sales-outstanding-dso)
- **Used in:** RevOps, Finance (same definition)

### Bad Debt Rate
Percentage of revenue written off as uncollectable.
- **Canonical definition:** [Finance Metrics](metrics/finance.md#bad-debt-rate)
- **Used in:** Finance, RevOps (same definition)

---

## Reliability Terms

### Uptime / Availability
Percentage of time service is operational.
- **Canonical definition:** [Engineering Metrics](metrics/engineering.md#uptime-availability)

### SLA (Service Level Agreement)
Contractual commitment for service levels (uptime, response time, etc.).

### Incident
An unplanned interruption or degradation of service.
- **Severity levels:** SEV1 (critical), SEV2 (major), SEV3 (minor), SEV4 (low)

### MTTR (Mean Time to Resolve)
Average time from incident start to resolution.
- **Canonical definition:** [Engineering Metrics](metrics/engineering.md#mean-time-to-resolve-mttr)
- **Distinct from:** [Mean Time to Recovery](metrics/engineering.md#mean-time-to-recovery-mttr), the DORA measure from failure to service restored, which shares the abbreviation.

### Error Rate
Percentage of requests resulting in errors.
- **Canonical definition:** [Engineering Metrics](metrics/engineering.md#error-rate)
- **Product variant:** User-facing error rate (per user action)

---

## Pipeline Terms

### Pipeline
Total value of active sales opportunities.
- **Canonical definition:** [Sales Metrics](metrics/sales.md#pipeline-value)

### Pipeline Coverage
Ratio of unweighted pipeline value to quota.
- **Canonical definition:** [Sales Metrics](metrics/sales.md#pipeline-coverage-ratio)

### Win Rate
Percentage of opportunities closed as won.
- **Canonical definition:** [Sales Metrics](metrics/sales.md#win-rate)
- **Used in:** Sales, Partnerships (partner win rate)

### Sales Cycle
Time from opportunity creation to close.
- **Canonical definition:** [Sales Metrics](metrics/sales.md#sales-cycle-length)

---

## Engagement Terms

### Session
A period of continuous user activity in the product.
- **Ends:** After defined inactivity period (typically 30 minutes)

### DAU / WAU / MAU
Daily / Weekly / Monthly Active Users.
- **Canonical definition:** [Product Metrics](metrics/product.md)

### Stickiness
DAU/MAU ratio: how often users return.
- **Canonical definition:** [Product Metrics](metrics/product.md#daumau-ratio-stickiness)

### Feature Adoption
Percentage of users using a specific feature.
- **Canonical definition:** [Product Metrics](metrics/product.md#feature-adoption-rate)

### Activation
Moment when new user experiences core product value.
- **Definition:** Product-specific, must be explicitly defined
- **Canonical framework:** [Product Metrics](metrics/product.md#activation-rate)

---

## Operational Entities

The things the departmental metrics count, beside the customer hierarchy under Foundational Entities. Each is an entity in the ontology with a dataset of its own. Its definition page lists the fields and relationships the standard records for it. Lead, Opportunity and User are defined under Customer Terms.

### Campaign
A marketing initiative that runs on one channel. The standard records what each campaign spent in each period.
- **Also called:** Marketing Campaign, Initiative
- **Key metrics at this level:** CAC by Channel, Paid Media Efficiency (ROAS)

### Contact
A named person at a customer account with a part in buying, renewing or expanding: an executive sponsor, a decision maker, a champion, a day-to-day contact or procurement.
- **Also called:** Stakeholder
- **Distinct from:** User (a person who uses the product), Lead (a person or company that is yet to be qualified)
- **Key metrics at this level:** Contact Coverage, Executive Sponsor Coverage

### Ticket
A support request from a customer or user, tracked from the moment it is created until it is resolved. A ticket that is reopened stays one ticket.
- **Also called:** Support Case
- **Distinct from:** Issue (an entry in the engineering backlog), Incident (an interruption of the service)
- **Key metrics at this level:** Ticket Volume, First Contact Resolution (FCR), Resolution Time (Time to Resolution)

### Knowledge Article
A self-service help article. The standard records how many support requests each article deflected in each period.
- **Also called:** Help Article, KB Article
- **Key metrics at this level:** Self-Service Rate (Ticket Deflection)

### Employee
A person employed by the company, in any department. Sales reps and consultants are employees. Headcount counts the employees whose status is active on the day.
- **Also called:** Team Member
- **Distinct from:** User (a person at a customer who uses the product), Contact (a person at a customer involved in the commercial relationship)
- **Key metrics at this level:** Total Headcount, Time to Hire, Revenue per Employee

### Requisition
An approved opening for a role, open from the day it is opened until it is filled or closed.
- **Also called:** Job Opening, Req
- **Key metrics at this level:** Open Positions, Time to Fill, Offer Acceptance Rate

### Invoice
A bill issued to a customer, with its amount, the service period it covers, the amount still outstanding and its payment status.
- **Also called:** Billing Document
- **Distinct from:** Revenue_Event (a change in recurring revenue in the Commercial Event Ledger). An invoice records what was billed and collected
- **Key metrics at this level:** Billings, Accounts Receivable Balance, Collection Rate, Aging Buckets

### Quote
A priced offer sent to a prospect or customer before an order, with its list price, its quoted price and the number of revisions it took.
- **Also called:** Proposal, Pricing Quote
- **Key metrics at this level:** Quote Volume, Quote Cycle Time, Discount Rate

### Order
An accepted quote in fulfilment, from the time it is received to the time it is completed.
- **Also called:** Sales Order
- **Key metrics at this level:** Order Processing Time, Order Error Rate, Quote-to-Order Rate

### Partner
An external organisation that sources, influences or resells deals. A partner is recruited, becomes active and may churn. The partner counts read the active ones.
- **Also called:** Channel Partner
- **Key metrics at this level:** Total Active Partners, Partner Activation Rate, Partner Churn Rate, Partner Win Rate

### Deal Registration
A partner's claim on an opportunity it brought, followed from the day it is registered to the close of the opportunity.
- **Also called:** Partner Registration
- **Key metrics at this level:** Partner Deal Registration Volume, Deal Registration-to-Close Rate, Partner Sales Cycle

### Project
A professional services engagement for a customer, with a start date, a target date, budgeted hours, revenue and cost.
- **Also called:** Engagement, SOW
- **Key metrics at this level:** On-Time Delivery, On-Budget Delivery, Project Margin

### Project Milestone
A dated checkpoint inside a project, with a planned date and an actual date.
- **Also called:** Milestone
- **Key metrics at this level:** Project Milestone Completion Rate

### Deliverable
A piece of work a project hands to the customer, which the customer accepts or sends back for rework.
- **Also called:** Work Product
- **Key metrics at this level:** Rework Rate

### Plan
A priced package that subscriptions are sold on (Starter, Pro, Enterprise), with a name and a billing period.
- **Also called:** Tier, Pricing Plan, Package
- **Distinct from:** Segment (classifies the customer), Product (a purchasable part of the offering)
- **Used in:** The `by_plan` breakdown of MRR

### Product
A separately purchasable part of the offering, such as a module or a SKU, with a name and a product line.
- **Also called:** Module, SKU
- **Distinct from:** Plan (the package a subscription is priced on), Feature (a unit of functionality)
- **Used in:** The `by_product` breakdown of Licence Utilisation

### Feature
A unit of product functionality, with its planned and actual ship dates and the date customers first used it.
- **Also called:** Capability
- **Key metrics at this level:** Feature Delivery Rate, Time to Market, Breadth of Adoption

### Release
A versioned set of features shipped to customers on a date. A feature names the release it shipped in.
- **Also called:** Version
- **Distinct from:** Deployment (one change reaching production)
- **Key metrics at this level:** Release Frequency

### Deployment
A change shipped to production, with the time of its commit and the incident it caused, if any.
- **Also called:** Deploy, Production Change
- **Distinct from:** Release (the versioned set of features customers receive)
- **Key metrics at this level:** Deployment Frequency, Lead Time for Changes, Change Failure Rate

### Issue
A tracked bug, feature request, question or incident report in the engineering backlog, with its source (a user report, internal or monitoring) and the environment it was found in.
- **Also called:** Bug, Defect, Feature Request
- **Distinct from:** Ticket (the support request a customer raises)
- **Key metrics at this level:** Bug Escape Rate, Feature Request Volume, User-Reported Issues

### Vulnerability
A security weakness found in the product or its infrastructure, tracked from its discovery until it is patched or accepted.
- **Also called:** CVE, Security Finding
- **Key metrics at this level:** Vulnerability Count, Time to Patch

---

## Time-Based Metrics

### TTFV (Time to First Value)
Time from contract start to achieving first meaningful value.
- **Canonical definition:** [Onboarding Metrics](metrics/onboarding.md#time-to-first-value-ttfv)

### FRT (First Response Time)
Time from ticket/request to first human response.
- **Canonical definition:** [Support Metrics](metrics/support.md#first-response-time-frt)

### Resolution Time
Time from request to final resolution.
- **Canonical definition:** [Support Metrics](metrics/support.md#resolution-time-time-to-resolution)

### Lead Time for Changes
Time from code commit to production deployment.
- **Canonical definition:** [Engineering Metrics](metrics/engineering.md#lead-time-for-changes)

---

## Percentile Conventions

When reporting distributions:
- **Median (P50):** Middle value, use for "typical" experience
- **P95:** 95th percentile, use for "almost everyone" experience
- **P99:** 99th percentile, use for tail/worst case

**Prefer percentiles to averages** for latency and time metrics, because outliers skew averages. MTTR keeps the mean its name declares.

---

## Counting Conventions

### Point-in-Time vs Period
- **Point-in-time:** Value at a specific moment (e.g., "Customers as of Dec 31")
- **Period:** Activity during an interval (e.g., "Customers acquired in Q4")

### Beginning vs Ending
- **Beginning of period:** Value at start (for retention calculations)
- **End of period:** Value at end (for current state)

### Unique vs Total
- **Unique:** Deduplicated count (e.g., unique users)
- **Total:** All occurrences (e.g., total sessions)

---

## Measurement Period Conventions

Standard measurement frequencies by metric type. Always specify the period used.

### Revenue Metrics
| Metric | Typical Period | Notes |
|--------|---------------|-------|
| MRR | Monthly | Point-in-time, end of month |
| ARR | Monthly | MRR × 12, point-in-time |
| MRR Growth Rate | Monthly | Month-over-month comparison |
| New/Expansion/Churned/Contraction MRR | Monthly | Activity during the month |

### Retention Metrics
| Metric | Typical Period | Notes |
|--------|---------------|-------|
| NRR | Annual (trailing 12 months) | Monthly for operational tracking; annualise if using shorter periods |
| GRR | Annual (trailing 12 months) | Same as NRR |
| Logo Churn Rate | Monthly or Annual | Always specify which; monthly × 12 ≠ annual |
| Revenue Churn Rate | Monthly | Annualise for comparison: 1 - (1 - monthly rate)^12 |

### Efficiency Metrics
| Metric | Typical Period | Notes |
|--------|---------------|-------|
| CAC | Quarterly | Lag 1-2 months for long sales cycles |
| LTV | N/A | Lifetime calculation, not periodic |
| CAC Payback | Quarterly | Result in months |
| Gross Margin | Monthly or Quarterly | Aligns with financial reporting |
| Rule of 40 | Annual | YoY growth + trailing margin |

### Engagement Metrics
| Metric | Typical Period | Notes |
|--------|---------------|-------|
| DAU/WAU/MAU | Daily/Weekly/Monthly | Rolling windows |
| NPS | Quarterly or Annual | Avoid survey fatigue |

---

## GASP Framework Terms

The terms below describe the GASP Standard itself: how metrics are classified, how events are captured, how access is scoped and how the twin is assembled. They sit apart from the SaaS business concepts above. You will see these terms in the MCP server output, the ontology, the adapter schema and the governance framework.

### CEL (Commercial Event Ledger)
The atomic, immutable event layer from which the GASP revenue, retention and cost metrics derive. If a commercial event is not in the CEL, it does not exist for metric purposes. Operational metrics read the other datasets in the ontology.
- **Canonical definition:** [CEL](cel.md#commercial-event-ledger-cel)
- **Used in:** All revenue, retention and cost metrics

### ATL (Attribution Taxonomy Layer)
The tagging layer that classifies CEL events by lifecycle stage, expansion type and cost function. ATL tags let each dual-lens metric compute its Operating form and its Market form from the same events.
- **Canonical definition:** [ATL](atl.md#attribution-taxonomy-layer-atl)
- **Used in:** Core metrics with dual-lens forms (ARR, NRR, CAC, LTV, LTV:CAC, CAC Payback, Gross Margin, Churn)

### Adapter
The mapping that connects GASP's canonical vocabulary to your warehouse: a table for each GASP dataset you have, a column for each field and optional owners for field data and metric definitions. It is written as a GASP adapter (JSON) or as an Apache Ossie mapping; every GASP tool reads either.
- **Reference:** [Adapter Guide](/v1/adapter)

### Digital Twin
The combination of the GASP standard (metrics, relationships, ontology), your adapter (warehouse mapping) and an MCP server (agent access layer). Together they form a read-only semantic model of how a SaaS business operates. Agents query the twin instead of the source systems.
- **Reference:** [SaaS Digital Twin](/v1/digital-twin)

### Ontology
The structured representation of GASP's entities, concepts, fields, datasets, source categories, temporal semantics and validation rules. The ontology sits below the metric layer and provides the canonical vocabulary that adapters, queries and agents reference.
- **Reference:** ontology.json in the GASP repository

### Signal Type
A classification that describes what kind of signal a metric provides. Every GASP metric has exactly one primary signal type; some carry a secondary.
- **Outcome.** A result that matters on its own (ARR, NRR, Gross Margin).
- **Leading.** Predicts a future outcome (Pipeline Value, Health Score, NPS).
- **Efficiency.** A ratio measuring productivity (CAC Payback, LTV:CAC, Magic Number).
- **Operational.** Operational health or throughput (MTTR, Ticket Volume, Deployment Frequency).
- **Reference:** [Taxonomy](/v1/taxonomy)

### Sensitivity Tier
GASP's recommended data sensitivity classification for each metric. Aligns with ISO 27001 and OSSA `data_classification` conventions.
- **`public`.** Shareable externally with no restriction (rare for internal SaaS metrics).
- **`internal`.** Shareable across the organisation. Default for most operational metrics.
- **`confidential`.** Cross-functional but sensitive. Typically restricted to managers and above.
- **`restricted`.** Highly sensitive. Executive and finance-leadership only by default.
- **Reference:** [Governance](/v1/governance#sensitivity-tier)

### Access Scope
GASP's recommended filtering pattern for each metric. Describes whether the metric is naturally filterable by user context.
- **`unscoped`.** Same value for everyone with access (e.g. company-wide ARR).
- **`department-scoped`.** Filtered by the viewer's department context.
- **`owner-scoped`.** Visible only for records the viewer owns or manages. Interpretation (individual, team, territory, book, segment) lives in the adapter.
- **Reference:** [Governance](/v1/governance#access-scope)

### Change Nature
Optional CEL field that captures the intent behind a revenue movement. Does not alter metric calculations. Enables downstream analysis of revenue quality (e.g. Adjusted NRR).
- **`permanent`.** Durable shift in the customer relationship (default when omitted).
- **`temporary`.** Expected to reverse within a defined period: a contract or an add-on of 12 months or more with no renewal, a discount with an end date. A term under 12 months with no renewal is [fixed-term revenue](#fixed-term-revenue) and has no event to tag.
- **`scheduled_reversal`.** Reverses a prior `temporary` event.
- **Reference:** [CEL change_nature](/v1/cel#change-nature)

### Segment
The customer classification by size, vertical or fit (SMB, Mid-Market, Enterprise or the organisation's own scheme), recorded in the `segment` field. Revenue, contract, amendment and credit events carry the segment as of the event; the customer and subscription snapshots carry it as of the snapshot. A breakdown of a metric over a cohort (NRR, GRR) groups the customers by the segment each held on the cohort's day. Segment is a dimension for slicing metrics rather than an ATL tag. Pricing tier lives on the plan.
- **Canonical definition:** [CEL segment](cel.md#segment-on-events)
- **Used in:** Named `by_segment` breakdowns of MRR, ARR, ARPA, NRR, GRR, the customer counts, the churn and movement metrics, the health score metrics, Expansion Rate and Consumption Revenue

### Structured Formula
A decomposed representation of a metric's canonical formula, derived from formulas.json: explicit references to other metric nodes (with roles like numerator, denominator, addend) and the raw fields required. Enables agents to walk the dependency tree without parsing formula text.
- **Reference:** ontology.json structuredFormulas in the GASP repository

### Metric Owner
The named team or person responsible for a metric definition in an organisation's adapter. The adapter schema recommends an owner for every metric you report and the validator lists metrics without one. When a metric value is disputed, the owner resolves the dispute. GASP provides the canonical definition; the owner decides whether their organisation follows it or deviates and documents any deviation.
- **Reference:** [Adapter Guide](/v1/adapter#metric-owners)

### Temporal Semantics
GASP's structured description of a metric's time grain, aggregation method and reporting frequency. Each metric has a mapping (e.g. MRR = End-of-month snapshot, Daily sync).
- **Reference:** ontology.json temporalSemantics in the GASP repository

---

## Null Handling

When data is missing:
- **Exclude from calculations:** Don't impute or assume
- **Report coverage:** What percentage of records have data
- **Flag uncertainty:** If sample size is too small, note it

---

## Benchmark Sources

When benchmarks are cited in this standard, they are drawn from:
- [SaaS Metrics Standards Board](https://www.saasmetricsboard.com/): core metric definitions
- [KeyBanc Capital Markets SaaS Survey](https://www.key.com/businesses-institutions/industry-expertise/saas-resources.html): annual survey of private SaaS companies
- [SaaS Capital](https://www.saas-capital.com/research/): retention and growth benchmarks
- [OpenView/High Alpha SaaS Benchmarks](https://visible.vc/startup-benchmarks/): comprehensive annual report
- [Benchmarkit](https://www.benchmarkit.ai/2025benchmarks): CAC, payback, efficiency metrics
- [Bessemer Cloud Index](https://cloudindex.bvp.com/): public SaaS company performance tracking
- [ICONIQ Growth](https://www.iconiq.com/growth/insights): SaaS scaling and efficiency research
- [McKinsey](https://www.mckinsey.com/industries/technology-media-and-telecommunications/our-insights/saas-and-the-rule-of-40-keys-to-the-critical-value-creation-metric): Rule of 40 analysis
- [DORA State of DevOps Report](https://dora.dev/research/): engineering metrics
- [Gainsight](https://www.gainsight.com/resource/the-customer-success-index-2024/): customer success metrics
- [Mixpanel](https://mixpanel.com/benchmarks/): product metrics

Benchmarks are general guidance. Your targets may differ based on business model, market and stage.

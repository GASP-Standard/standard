# Core Business Metrics

These metrics describe the health of a SaaS business. Every SaaS business should track them.

**Foundation:** Core metric definitions follow industry consensus, informed by sources including the [SaaS Metrics Standards Board](https://www.saasmetricsboard.com/), SaaS Capital and KeyBanc.

---

## Revenue Metrics

### MRR (Monthly Recurring Revenue)

**Definition:** The total predictable revenue from active subscriptions, normalised to a monthly value.

**Formula:**
```
MRR = Sum of (Monthly subscription value for all active customers)
```

For annual contracts:
```
MRR contribution = Annual Contract Value / 12
```

**Include:**
- Recurring subscription fees under a contract of 12 months or more, or a shorter plan that renews
- Term licence fees, on-premises software included, by the same test
- Support, maintenance and managed services sold on subscription terms, by the same test
- Expansion and upgrade revenue
- Discounts (use discounted amount, not list price)

**Exclude:**
- One-time fees (setup, implementation, a perpetual licence fee, hardware sold outright)
- Professional services at any length, even when the work repeats ([Services Revenue](professional-services.md#services-revenue))
- Fixed-term revenue: product access sold for under 12 months with no renewal
- Trial accounts and free users
- Usage no commitment covers: usage billed above a commitment and usage billed on demand. Committed usage counts by the same test
- Non-recurring charges

Usage no commitment covers is reported as [Consumption Revenue](finance.md#consumption-revenue). That is usage billed above a commitment and usage billed on demand. The commitment itself counts and the usage beyond it stays out, invoiced or not: the SaaS Metrics Standards Board holds that "the revenue associated with usage based pricing that exceeds committed minimums (overages) should not be part of ARR - regardless of the overage being invoiced". A pack of credits bought once and an automatic top-up are [usage paid for in advance](finance.md#consumption-revenue), reported the same way: each is a purchase with no term and no renewal. [Usage Run-Rate](finance.md#usage-run-rate) annualises all of it beside ARR.

**The year-or-renewal test:** A subscription counts in MRR when its contract runs 12 months or more or when a shorter plan renews. A contract renews when it carries a renewal provision (it continues unless cancelled, or the customer holds an option to renew) or when it follows an earlier term with no break in access. Product access sold for under 12 months with neither is [fixed-term revenue](../definitions.md#fixed-term-revenue): it is reported on a line of its own beside MRR, it stays out of MRR and ARR and its end is neither churn nor contraction. Twelve months means 365 days of access or more. The test is applied to each subscription by its own term and its own renewal provision, so one customer can hold both kinds.

| What is sold | Counts in MRR and ARR | Can churn? |
| --- | --- | --- |
| A monthly or quarterly plan that renews | Yes | Yes |
| A contract of 12 months or more that renews | Yes | Yes |
| A contract of 12 months or more with no renewal | Yes | Yes, on the day it ends |
| A contract under 12 months with no renewal | No. Fixed-term revenue | No |
| A second short contract that follows the first with no break | Yes | Yes |
| An add-on under 12 months with no renewal, sold to a customer on a renewing subscription | No. Fixed-term revenue | No |
| An add-on that ends with its parent contract and renews with it | Yes | Yes |
| A paid pilot or proof of concept under 12 months with no renewal | No. Fixed-term revenue | No |
| A free trial | No | No |
| Committed usage, a contracted minimum | By its contract, like the subscriptions above | Yes, if it counts |
| Usage above the commitment | No. Consumption Revenue | No |
| Support, maintenance or a managed service sold on subscription terms | By its contract, like the subscriptions above | Yes, if it counts |
| A term licence, on-premises software included | By its contract, like the subscriptions above | Yes, if it counts |
| A perpetual licence fee | No | No |
| Maintenance on a perpetual licence | By its contract, like the subscriptions above | Yes, if it counts |
| Hardware sold outright | No | No |
| Hardware a subscription's price includes, with no separate charge | By its contract, like the subscriptions above | Yes, if it counts |
| Delivered work: implementation, consulting, training, a build | No, at any length. Services Revenue | No |
| One-time fees such as setup | No | No |
| Usage billed on demand with no commitment | No. Consumption Revenue | No |
| A pack of credits bought once, automatic top-ups included | No. Consumption Revenue as the credits are used | No |
| Credits billed every month until the customer cancels | Yes | Yes |

The third column says whether the revenue can count against Revenue Churn Rate and GRR. Whatever counts in MRR is lost revenue on the day it ends and whatever stays outside MRR has none to lose.

**Licences and hardware:** A term licence counts by the same test as a subscription, whether the software runs in the vendor's cloud or on the customer's premises. A perpetual licence fee and hardware sold outright are charged once and stay out of MRR and ARR. Maintenance on a perpetual licence counts by its own term and renewal. Hardware that a subscription's price includes, with no separate charge, is part of that subscription.

**When a contract starts or ends:**

| What happens | How it is reported |
| --- | --- |
| A contract that counts in MRR expires or is cancelled | Churned MRR and a churned customer, in the month it ends |
| It ends and the customer keeps another subscription | Contraction MRR. The customer has not churned |
| It ends early | Churned MRR on the day it ends. Contraction MRR when another subscription stays |
| The customer gives notice of a later ending or holds a right to cancel it has not used | Nothing in MRR until the day the ending takes effect, when it is reported as above |
| A payment is late and the subscription stays open | Nothing in MRR moves. The subscription keeps its MRR and the customer stays a customer while the invoice is collected |
| A customer stops paying inside a committed term and the contract stays in force | Nothing in MRR moves. The contract is invoiced and keeps its MRR until the day it ends |
| The subscription is cancelled for non-payment | Churned MRR and a churned customer, on the day the cancellation takes effect and the subscription ends |
| A customer moves from every paid plan to a free plan | Churned MRR and a churned customer, on the day the paid plan ends |
| A fixed-term contract ends, on schedule or early | Nothing in MRR, in churn or in contraction |
| A customer with fixed-term revenue alone signs a contract that counts | New MRR from that contract's start date |
| A second short contract follows the first with no break | New MRR from the second contract's start date. The first term stays fixed-term revenue |
| A customer who already has MRR adds a contract that counts | Expansion MRR |
| A contracted step up takes effect, in a ramp or a stepped price | Expansion MRR on the day the step takes effect. MRR and ARR hold the current step until then |
| A customer who churned comes back on a contract that counts | Reactivation MRR from that contract's start date, counted apart from New MRR and New Customers |

In the data the `subscription` dataset and the ledger hold the contracts that count. [Fixed-Term Revenue](finance.md#fixed-term-revenue) is recognised under the `fixed_term` revenue type, its contract counts in [Bookings](finance.md#bookings) at total contract value with no ACV and a customer whose only paid contracts are fixed-term holds the status `fixed_term`, outside [Total Customers](#total-customers).

**A right to cancel and notice:** The stated term and the renewal provision decide the test. A clause that lets the customer cancel for convenience changes neither, so the contract counts at its stated value until an ending takes effect. Notice of a future ending moves nothing in MRR or ARR until that day. On that day it is Churned MRR for a customer left with no MRR and Contraction MRR for one who keeps another subscription. [CARR net of known churn](finance.md#carr-contracted-annual-recurring-revenue) takes a cancellation off from the day notice is given.

**Late payment:** A subscription with a payment overdue keeps its MRR and its customer stays a customer while the invoice is collected. When the subscription is cancelled for non-payment it is Churned MRR and a churned customer on the day the cancellation takes effect and the subscription ends, which can fall after the day the payment was missed. A contract with a committed term, one the customer has agreed to pay for to its last day, is read the same way. While the company holds the customer to the term the contract is invoiced and keeps its MRR, whatever has been paid and whenever the customer asked to leave. It is Churned MRR and a churned customer on the day the contract ends, whether the company ends it early or the term runs out with no renewal. An invoice left unpaid stays in [Billings](finance.md#billings) under its payment status and enters [Bad Debt Rate](finance.md#bad-debt-rate) when it is written off. A customer who pays and comes back after the subscription has ended returns as [Reactivation MRR](#reactivation-mrr).

**A move to a free plan:** A customer who leaves every paid plan for a free plan has stopped paying and is no longer a customer, though their users may stay. The SaaS Metrics Standards Board limits the customer count to "those customers that are currently on contract and generating revenue". The MRR they held is Churned MRR and they are a churned customer on the day the paid plan ends, so they leave [Total Customers](#total-customers) and count as lost in [Logo Churn Rate](#logo-churn-rate-customer-churn), [Net Revenue Retention](#net-revenue-retention-nrr) and [Gross Revenue Retention](#gross-revenue-retention-grr). A customer who moves one subscription to a free plan and keeps another that is paid has contracted, as with any downgrade. In the data a free plan carries no MRR and the account holds the `customer_status` `churned` from that day. If they take a paid plan again they return as [Reactivation MRR](#reactivation-mrr).

**Ramps and stepped prices:** A contract whose price steps up over its term counts each step from the day it takes effect. MRR holds the current step and ARR is 12 times it, never the average over the term and never a later year's price. Each step up is Expansion MRR on its day and takes the [Attribution Taxonomy Layer](../atl.md) tag of what changes, as any expansion does: more seats or volume is `same_product` and a higher price for the same service is `pricing_adjustment`. [CARR](finance.md#carr-contracted-annual-recurring-revenue) reads a step the same way: an uplift signed for a later date enters when it takes effect.

**Temporary changes:** A contract of 12 months or more with no renewal counts in MRR at its monthly value until the day it ends, when it is Churned MRR, or Contraction MRR if the customer keeps another subscription. The [Commercial Event Ledger](../cel.md#change-nature) marks its movements with `change_nature` (`temporary` when it starts, `scheduled_reversal` when it ends), as it does a discount with an end date, so this revenue can be told apart and Adjusted NRR and Adjusted GRR leave it out.

**Inputs:**
- Active customer list
- Subscription/contract value for each customer
- Contract term (monthly/annual)

MRR is reported per plan (by plan id and plan name) and per customer segment.

**What it tells you:** The current monthly size of your recurring revenue base.

**Important:** MRR is a business insights metric, not a GAAP/FASB accounting term. It is representative of, but not identical to, recognised revenue.

**Common mistakes:**
- Including one-time fees (setup, professional services)
- Including a short contract that will never renew, such as a six-month project or a paid pilot
- Including usage/consumption revenue that isn't guaranteed
- Double-counting customers during plan changes
- Not normalising annual contracts to monthly
- Treating MRR as an accounting figure

**Related metrics:** ARR, MRR Growth Rate, New MRR, Expansion MRR, Churned MRR

**Sources:**
- [Baremetrics: MRR Definition](https://baremetrics.com/academy/saas-calculate-mrr)
- [Maxio: Monthly Recurring Revenue Defined](https://www.maxio.com/saaspedia/monthly-recurring-revenue-defined-for-a-saas-business)
- [ChurnZero: Monthly Recurring Revenue](https://churnzero.com/churnopedia/monthly-recurring-revenue-mrr/)
- [SaaS Metrics Standards Board: ARR](https://www.saasmetricsboard.com/annual-recurring-revenue) (services stay out even when they recur; overage stays out, invoiced or not; churn comes off in the month the contract ends)
- [ChartMogul: What is ARR?](https://chartmogul.com/blog/what-is-arr/) (contracts under 12 months)
- [SaaS Metrics Standards Board: Logo Retention](https://www.saasmetricsboard.com/logo-retention) (the customer count holds customers on contract and paying; freemium and trial accounts stay out)
- [Kellblog: mapping annual to monthly SaaS metrics](https://www.kellblog.com/mapping-from-annual-to-monthly-and-usage-based-saas-metrics/) (recurring means it comes up for renewal)

---

### ARR (Annual Recurring Revenue)

**Definition:** The annualised value of recurring revenue. ARR states the recurring revenue in place on one day as a yearly figure.

**Note:** The abbreviation is read two ways in the industry:
1. **Annual Recurring Revenue**: recurring revenue from subscriptions and commitments, annualised. This is ARR in the GASP Standard.
2. **Annualised run rate**: the revenue of a recent period multiplied up to a year, whatever its kind. This is [Run-Rate Revenue](../definitions.md#run-rate-revenue), a measure of its own.

Stripe draws the line: "Annualised run rate deals with all kinds of revenue, while annual recurring revenue looks only at recurring revenue from established contracts and subscriptions." The SaaS Metrics Standards Board holds that ARR "should not include one-time fees or professional services even if they are recurring". Run-rate revenue takes in usage no commitment covers, fixed-term contracts, credits bought once and services, each of which stays out of ARR. DigitalOcean reports annual run-rate revenue under the abbreviation and annualises its revenue: the last month multiplied by 12 until the fourth quarter of 2024 and the most recent quarter multiplied by four since. A company that reports a run rate names it Run-Rate Revenue and states the period it annualised.

ARR itself is computed two ways: MRR × 12 or the sum of annualised contract values. The GASP Standard uses **MRR × 12**, the Board's formula, for consistency across business models.

**Formula:**
```
ARR = MRR × 12
```

**Include:** Same inclusions/exclusions as MRR, annualised, so the [year-or-renewal test](#mrr-monthly-recurring-revenue) decides ARR too. Fixed-term revenue stays out: annualising a contract shorter than a year would state it above its total value. A contract of 12 months or more with no renewal is annualised like any other MRR until it ends. ARR is a measure at a point in time, so an ending that is known in advance comes off on the day it happens. The `change_nature` tag on the ledger marks that revenue for anyone who filters on it.

**Industry equivalents:** Consumption companies call this figure Baseline ARR: GASP's ARR includes contractual commitments and leaves uncommitted usage out. Contracted ARR (CARR), which adds contracts that are signed and have not yet started, is a metric of its own: [CARR](finance.md#carr-contracted-annual-recurring-revenue). Consumption companies that report usage inside ARR are reporting [ARR Including Usage Run-Rate](finance.md#arr-including-usage-run-rate), which the GASP Standard names separately.

ARR is reported per customer segment.

**What it tells you:** The scale of the business on an annual basis. Used for valuation, planning and investor reporting.

**Common mistakes:**
- Calculating from annual contracts directly without normalising (leads to timing mismatches)
- Treating ARR as cash (it measures recurring revenue at a point in time, not collected revenue)
- Reporting Run-Rate Revenue, a recent period's total revenue annualised, under the name ARR

**Sources:**
- [SaaS Metrics Standards Board: ARR](https://www.saasmetricsboard.com/annual-recurring-revenue)
- [ChartMogul: ARR Definition](https://chartmogul.com/saas-metrics/arr/)
- [Maxio: Annual Recurring Revenue](https://www.maxio.com/saaspedia/arr)
- [Stripe: Annualised run rate and annual recurring revenue](https://stripe.com/gb/resources/more/what-is-annualized-run-rate-arr-how-to-calculate-arr-and-use-it-strategically)
- [DigitalOcean: Form 10-K, 2024](https://www.sec.gov/Archives/edgar/data/1582961/000158296125000035/docn-20241231.htm)

#### Operating Form: ARR-O

ARR-O measures organic recurring revenue by excluding MRR changes that come from mechanical pricing or contract restructuring rather than genuine customer expansion.

**CEL Source:** `Revenue_Event`, `Amendment_Event`
**ATL Inclusion:** All `expansion_classification` values **except** `pricing_adjustment` and `recontracting`

**Formula:**
```
ARR-O = (MRR - TTM_Pricing_Adjustment_MRR - TTM_Recontracting_MRR) × 12
```
Where TTM_Pricing_Adjustment_MRR and TTM_Recontracting_MRR are the MRR changes tagged with `expansion_classification` `pricing_adjustment` or `recontracting` in the trailing 12 months, counted for customers active at period end. MRR is the period-end MRR used by ARR-M. ARR-O is therefore a trailing twelve month measure. Stripping price rises out of ARR is a GASP construct rather than an industry convention; where price and volume are separated elsewhere, it is a growth decomposition over the period.

**What it tells you:** The recurring revenue that customers created by adopting and expanding, annualised, with price rises and recontracting taken out. It is the part of ARR most likely to last.

#### Market Form: ARR-M

ARR-M is total reported ARR including all sources of recurring revenue change. This is the number investors see and public comparables use.

**CEL Source:** `Revenue_Event`, `Amendment_Event`
**ATL Inclusion:** All `expansion_classification` values included

**Formula:**
```
ARR-M = MRR × 12
```
All MRR sources included.

**What it tells you:** The scale of the business as reported to the market. The number used in valuation multiples and investor benchmarks.

#### Bridge: ARR-O ↔ ARR-M

**Reconciliation:**
```
ARR-M = ARR-O + TTM_Pricing_Adjustment_MRR × 12 + TTM_Recontracting_MRR × 12
```

**Diagnostic:** The delta (ARR-M - ARR-O) is the **Durability Gap.** Because ARR-O subtracts only the trailing 12 months of tagged MRR change for customers active at period end, the Durability Gap is a trailing-year growth decomposition: it shows how much of reported ARR growth came from pricing and contract changes rather than organic customer expansion. A growing gap means ARR growth that may not last. KeyBanc tracks it implicitly in its annual SaaS survey. Public SaaS companies report total ARR (ARR-M), while internal planning teams strip out pricing actions to see the growth the product earned.

---

### ARPA (Average Revenue Per Account)

**Definition:** Average monthly recurring revenue per customer.

**Formula:**
```
ARPA = MRR / Active Customers
```

ARPA is reported per customer segment.

**What it tells you:** The average value of a customer on a monthly basis. Used in LTV and CAC Payback calculations.

**Note:** Some companies use ARPU (Average Revenue Per User) for user-based pricing. ARPA is account-level; ARPU is user-level.

---

### MRR Growth Rate

**Definition:** The month-over-month percentage change in MRR.

**Formula:**
```
MRR Growth Rate = (MRR this month - MRR last month) / MRR last month × 100
```

**Benchmarks:**
- Early stage (pre-$1M ARR): 15-20% MoM
- Growth stage ($1M-$10M ARR): 5-10% MoM
- Scale stage ($10M+ ARR): 2-5% MoM

**What it tells you:** The velocity of revenue growth.

**Sources:** [Baremetrics](https://baremetrics.com/academy/saas-calculate-mrr), [Chargebee](https://www.chargebee.com/resources/glossaries/what-is-net-mrr-growth/)

---

### New MRR

**Definition:** MRR generated from brand new customers acquired in the period.

**Formula:**
```
New MRR = Sum of (first month MRR from customers acquired this period)
```

**Example:** 5 new customers × $60/month plan = $300 New MRR

New MRR is reported per customer segment.

**What it tells you:** The output of your acquisition engine.

**Sources:** [Drivetrain](https://www.drivetrain.ai/strategic-finance-glossary/mrr-in-saas), [Precision](https://precision.co/blog/what-is-mrr)

---

### Expansion MRR

**Definition:** Additional MRR from existing customers through upgrades, add-ons, seat increases or price increases.

**Formula:**
```
Expansion MRR = Sum of (MRR increase from existing customers this period)
```

**Includes:** Upsells, cross-sells, add-ons, seat expansion, plan upgrades, price increases

Expansion MRR is reported per customer segment.

**What it tells you:** How much revenue you grow from customers you already have, which usually costs far less than winning new ones.

Net revenue churn turns negative once Expansion MRR exceeds Churned MRR plus Contraction MRR.

**Sources:** [Wall Street Prep](https://www.wallstreetprep.com/knowledge/expansion-revenue-mrr/), [Drivetrain](https://www.drivetrain.ai/strategic-finance-glossary/mrr-in-saas)

---

### Churned MRR

**Definition:** MRR lost from customers who cancelled their subscriptions.

**Formula:**
```
Churned MRR = Sum of (MRR from customers who churned this period)
```

Churned MRR is reported per customer segment.

**What it tells you:** The leakage in your revenue bucket from customer attrition.

**Sources:** [Drivetrain](https://www.drivetrain.ai/strategic-finance-glossary/mrr-in-saas), [Baremetrics](https://baremetrics.com/academy/saas-calculate-mrr)

---

### Contraction MRR

**Definition:** The reduction in MRR from existing customers who remain customers. Every decrease in committed recurring revenue counts, whether or not the service changed.

**Formula:**
```
Contraction MRR = Sum of (MRR decrease from existing customers who remain active)
```

**Includes:** Plan downgrades, removed seats, dropped add-ons, a subscription cancelled by a customer who keeps another, price reductions, discounts applied to a running subscription and contract changes that lower the monthly value

**A reduction with no change in service:** A customer paying $1,000 a month who moves to annual billing at a 10% discount pays $10,800 a year, which is $900 of MRR. The $100 is Contraction MRR, with the plan, the seats and the entitlements as they were. The [Commercial Event Ledger](../cel.md) records the reason: `expansion_classification` is `recontracting` for a restructured contract and `pricing_adjustment` for a price cut or a discount. A discount with an end date takes the [`change_nature`](../cel.md#change-nature) `temporary`, with a `scheduled_reversal` on the day it ends. A one-off credit or refund leaves MRR where it was and sits outside Contraction MRR, as does a move to annual billing at the same yearly price.

Contraction MRR is reported per customer segment.

**What it tells you:** How much recurring revenue the customers who stayed took away, by buying less or by paying less for the same service. The classification tag tells the two apart.

**Sources:** [Drivetrain](https://www.drivetrain.ai/strategic-finance-glossary/mrr-in-saas), [Precision](https://precision.co/blog/what-is-mrr), [ChartMogul](https://help.chartmogul.com/article/163-understanding-mrr-movements)

---

### Reactivation MRR

**Definition:** MRR regained from customers who had churned and signed up again in the period.

**Formula:**
```
Reactivation MRR = Sum of (first month MRR from previously churned customers who returned this period)
```

**Also known as:** Resurrected MRR, Win-back MRR, Reactivated MRR

A reactivation is the `reactivation` event in the [Commercial Event Ledger](../cel.md): the customer's status was `churned` and a new subscription starts. It is counted apart from New MRR, so win-back and acquisition can be judged on their own, and apart from Expansion MRR, which only existing customers generate.

Reactivation MRR is reported per customer segment.

**What it tells you:** How much lost revenue comes back. A rising share of net new MRR from reactivation usually means churn was recoverable (billing failures, seasonal pauses) rather than lost for good.

**Dual-lens note:** Net Revenue Retention (NRR) in its Market form counts reactivation of customers who were in the period-start cohort; the Operating form leaves it out, as [NRR](#net-revenue-retention-nrr) sets out.

**Sources:** [ChartMogul](https://help.chartmogul.com/article/163-understanding-mrr-movements), [Baremetrics](https://baremetrics.com/academy/saas-calculate-mrr)

---

### Carry MRR

**Definition:** The part of beginning MRR that existing customers kept paying in the period: beginning MRR less churned and contraction MRR, before any expansion.

**Formula:**
```
Carry MRR = Beginning MRR - Churned MRR - Contraction MRR
```

**Also known as:** Base MRR, Retained MRR, Renewal MRR

**What it tells you:** How much of last period's revenue base is still in place. Carry MRR is close to Gross Revenue Retention (GRR) in dollar terms: taken over the customers active at period start and divided by their beginning MRR, it equals GRR.

A falling Carry MRR beside rising Expansion MRR means retention is weakening under the growth.

**Sources:** [Baremetrics](https://baremetrics.com/academy/saas-calculate-mrr), [ChartMogul](https://help.chartmogul.com/article/163-understanding-mrr-movements)

---

### Net New MRR

**Definition:** The net change in MRR after accounting for all movements.

**Formula:**
```
Net New MRR = New MRR + Expansion MRR + Reactivation MRR - Churned MRR - Contraction MRR
```

**Example:**
$50,000 starting + $2,500 new + $5,000 expansion + $300 reactivation - $1,000 churned - $500 contraction = $56,300 ending

Ending MRR = Carry MRR + New MRR + Expansion MRR + Reactivation MRR, so the five movements and Carry MRR always reconcile to the period-end MRR.

**What it tells you:** Whether MRR grew or shrank over the period and by how much, after every movement is counted.

**Sources:** [Baremetrics](https://baremetrics.com/academy/saas-calculate-mrr), [Chargebee](https://www.chargebee.com/resources/glossaries/what-is-net-mrr-growth/)

---

### Bundle Pricing and MRR Allocation

**Definition:** When a subscription is sold as a bundle (a single SKU containing multiple products, features or services at one price), individual line items within the bundle have no explicit price. MRR must still be allocated to each component for accurate reporting of expansion, contraction and churn at the item level.

**The problem:** A customer pays $500/month for a "Growth Bundle" containing CRM, Analytics and Support. If they later remove Analytics, what was Analytics worth? Without allocation, you can't measure contraction MRR or product-level revenue.

**Industry standard method: Relative Standalone Selling Price (SSP)**

This is the method prescribed by ASC 606 / IFRS 15 for revenue recognition and used by Stripe, Zuora and Chargebee for bundle allocation:

```
Item MRR = (Item SSP / Sum of all item SSPs) × Bundle Price
```

**Steps:**
1. **Determine standalone selling price (SSP)** for each item. The price you would charge if the item were sold individually
2. **Calculate the allocation ratio.** Each item's SSP as a percentage of the total SSPs
3. **Apply the ratio to the bundle price.** This gives each item its allocated MRR

**Example:**

| Item | Standalone Price | Allocation % | Allocated MRR |
|------|-----------------|--------------|---------------|
| CRM | $300/mo | 50% | $250 |
| Analytics | $200/mo | 33% | $167 |
| Support | $100/mo | 17% | $83 |
| **Total SSP** | **$600/mo** | **100%** | **$500** |

The bundle discount ($100) is distributed proportionally across all items.

**When SSP is not observable:** If an item has never been sold individually, ASC 606 provides three estimation methods:
- **Adjusted market assessment.** Estimate what the market would pay
- **Expected cost plus margin.** Cost to deliver + target margin
- **Residual approach.** Allocate known SSPs first, remainder to the unknown item (use only when SSP is highly variable or uncertain)

**What this enables:**
- Accurate contraction/expansion MRR when bundle components change
- Product-level revenue attribution
- Meaningful churn analysis per product line
- Consistent reporting between finance (ASC 606) and operations (MRR)

**Common mistakes:**
- Allocating equally across items regardless of value
- Using cost as a proxy for value (low-cost items may have high customer value)
- Not updating SSPs when standalone pricing changes
- Treating the entire bundle as a single unit (hides component-level movements)

**Note:** MRR allocation for operational reporting should align with your ASC 606 / IFRS 15 revenue allocation where possible. Divergence between operational MRR and recognised revenue creates reconciliation problems.

**Sources:**
- [Stripe: Standalone Selling Prices](https://docs.stripe.com/revenue-recognition/standalone-selling-price)
- [Chargebee: Standalone Selling Price](https://www.chargebee.com/docs/revrec/revenue-recognition/standalone-selling-price)
- [Zuora: Fair Value / SSP in Multiple-Element Arrangements](https://web.archive.org/web/20231004172027/https://www.zuora.com/resource/fair-value-standalone-selling-price-multiple-element-arrangements-revpro/)
- [Maxio: SaaS Revenue Recognition and ASC 606](https://www.maxio.com/blog/saas-revenue-recognition-asc-606)

---

## Customer Count Metrics

The three counts behind every per-customer ratio. ARPA divides by Total Customers, CAC by New Customers and Logo Churn Rate by Total Customers at the start of the period, so the counts are metrics in their own right. They reconcile the way the MRR movements do: Total Customers at period end = Total Customers at period start + New Customers - Churned Customers, plus any reactivated customers, who return to the active count.

### Total Customers

**Definition:** The number of active customers at the end of the period.

**Formula:**
```
Total Customers = Count of customers with customer_status = active at period end
```

**Also known as:** Customer Count, Active Customers, Logos

**Counting:** One customer is one billing entity, whatever its number of users, seats or subscriptions (see [Customer](../definitions.md#customer)). Trial and free accounts are not customers until they pay. A pay-as-you-go account, one that buys usage or credit packs with no subscription, holds the status `pay_as_you_go` and is counted by [Consumption Net Revenue Retention](finance.md#consumption-net-revenue-retention), outside this number. An account whose only paid contracts are [fixed-term revenue](../definitions.md#fixed-term-revenue) holds the status `fixed_term` and is outside it too: it has no MRR, so it joins the count on the day a contract that counts in MRR starts.

Total Customers is reported per customer segment.

**What it tells you:** The size of the base. Watch it beside MRR, since a base growing faster than MRR means ARPA is falling.

---

### New Customers

**Definition:** The number of customers acquired in the period: customers whose first paid subscription started in the period.

**Formula:**
```
New Customers = Count of customers with a new revenue event in the period
```

**Also known as:** New Logos, Logo Acquisitions, Gross Adds

**Not:** Reactivated customers, who return through a `reactivation` event and are counted in Reactivation MRR; expansion of an existing customer, however large.

New Customers is reported per customer segment.

**What it tells you:** The output of the acquisition engine in logos rather than dollars. New Customers x ACV equals New MRR x 12, so when the two trends part, deal size has moved.

---

### Churned Customers

**Definition:** The number of customers lost in the period: customers whose last active subscription ended.

**Formula:**
```
Churned Customers = Count of customers with a churn event in the period
```

**Also known as:** Lost Logos, Logo Churn (count)

**Not:** Customers whose MRR fell but who kept at least one active subscription (contraction).

Churned Customers is reported per customer segment.

**What it tells you:** The numerator of [Logo Churn Rate](#logo-churn-rate-customer-churn). Logo churn concentrated in one segment shows here before it moves the blended rate.

---

## Retention Metrics

### Net Revenue Retention (NRR)

**Definition:** The percentage of revenue retained from existing customers over a period, including expansion, contraction and churn. Also known as Net Dollar Retention (NDR).

**Calculation Methods:**

Two methods are widely used. The **cohort method is preferred** because it keeps customers acquired during the period out by construction. The GASP Standard gets the same protection by running the formula method over the customers active at period start.

**1. Cohort Method (Preferred):**
Compare the MRR of a specific group of customers from one year ago to the MRR of those same customers today. New customers acquired during the period are excluded.

```
NRR = MRR of cohort today / MRR of same cohort 12 months ago × 100
```

**2. Formula Method:**
```
NRR = (Beginning MRR + Expansion MRR - Contraction MRR - Churned MRR) / Beginning MRR × 100
```

**Time period:** The GASP Standard measures NRR over the **trailing 12 months**, which smooths seasonality and is the basis boards and investors expect.

**Annualisation:** If calculating over a shorter period, annualise by raising to the appropriate power:
- Monthly NRR annualised: `(Monthly NRR / 100) ^ 12 × 100`
- Quarterly NRR annualised: `(Quarterly NRR / 100) ^ 4 × 100`

**Does NOT include:** New customer revenue. NRR measures existing customer behaviour only.

**Benchmarks (per KeyBanc 2024, SaaS Capital 2025):**
- Below 90%: Leaky bucket. Growth requires constant new acquisition.
- 90-100%: Stable. You keep what you have.
- 100-110%: Good. Existing customers grow. (Median for VC-backed SaaS: 101-106%)
- 110-120%: Great. Strong expansion motion.
- 120%+: Exceptional. Top quartile performance.

**Segment-specific benchmarks (per SaaS Capital 2025):**
- SMB-focused: 90-105% typical
- Mid-market: 105-115% typical
- Enterprise: 115-125% typical

NRR is reported per customer segment. Each customer counts in the segment held on the first day of the period, with every snapshot and event of theirs in the period.

**Usage and consumption:** For a customer on a commitment the commitment sits in the MRR base: a commitment raised is expansion and one lowered is contraction. Usage above a commitment is [Consumption Revenue](finance.md#consumption-revenue). It has no Revenue_Event and moves NRR in neither direction, as a pack of credits bought once or an automatic top-up moves none. The SaaS Metrics Standards Board records a debate over counting overage in NRR and asks that variable revenue, where a company includes it, "be clearly highlighted and consistently applied in all revenue based retention metrics". GASP keeps it out of NRR and GRR alike. Pay-as-you-go customers have no MRR and sit outside the cohort, as Snowflake keeps its on-demand customers outside its NRR. The retention of consumption revenue itself is [Consumption Net Revenue Retention](finance.md#consumption-net-revenue-retention), a separate basis reported under its own name.

**What it tells you:** Whether the customers you had a year ago are paying you more or less today. Above 100%, the existing base grows on its own and new customers add on top; below it, new sales first have to replace what the base lost.

**Common mistakes:**
- Calculating over inconsistent time periods
- Including new customer revenue (that's not NRR)
- Excluding small customers or segments
- Confusing with Gross Revenue Retention (GRR)

**Sources:**
- [SaaS Metrics Standards Board: NRR](https://www.saasmetricsboard.com/net-revenue-retention)
- [Wall Street Prep: Net Revenue Retention](https://www.wallstreetprep.com/knowledge/net-revenue-retention-nrr/)
- [ChurnZero: Net Revenue Retention](https://churnzero.com/churnopedia/net-revenue-retention/)

#### Operating Form: Cohort NRR (NRR-O)

NRR-O uses the cohort method and includes only organic expansion: growth on the same product. It excludes expansion from new modules, new buying centres, reactivation, recontracting and pricing actions.

**CEL Source:** `Revenue_Event`
**ATL Inclusion:**
- `lifecycle_attribution` ∈ (`retention`, `expansion`)
- `expansion_classification` = `same_product`
- Excludes: `expansion_classification` ∈ (`new_module`, `new_buying_centre`, `pricing_adjustment`, `recontracting`) and `lifecycle_attribution` = `reactivation`

**Formula:**
```
NRR-O = MRR of cohort today (organic only) / MRR of same cohort 12 months ago × 100
```

**What it tells you:** Whether customers expand because the product gives them more value, with cross-sell, reactivation and pricing taken out. It is the closest NRR gets to a product-market fit signal.

#### Market Form: Account NRR (NRR-M)

NRR-M uses the cohort method over the customers active at period start, the same construction public SaaS companies report and investors benchmark (Bessemer, KeyBanc). It counts every expansion plus reactivation of cohort customers and reads no `expansion_classification`, so an event with no tag counts in it. A customer who churned before the window and returns inside it is new business, not retention. A customer who churns and returns inside the window is in the cohort, so that reactivation counts.

**CEL Source:** `Revenue_Event`
**ATL Inclusion:**
- `event_type` = `expansion` included whatever its `expansion_classification`, an event with no tag among them
- `event_type` = `reactivation` included for customers in the period-start cohort
- Excluded: `lifecycle_attribution` = `acquisition`; reactivation of customers who had already churned before period start (new business)

**Formula:**
```
NRR-M = MRR of cohort today (all expansion types and cohort reactivation) / MRR of same cohort 12 months ago × 100
```
Equivalently, as the formula method over the same cohort:
```
NRR-M = (Beginning MRR + All Expansion MRR + Cohort Reactivation MRR - Contraction MRR - Churned MRR) / Beginning MRR × 100
```

**What it tells you:** The total revenue retention and expansion picture that investors use for benchmarking and valuation.

#### Bridge: NRR-O ↔ NRR-M

**Reconciliation:**
```
NRR-M ≈ NRR-O + Reactivation + Cross-Module + New Buying Centre + Pricing Adjustment + Recontracting expansion
```
(Expressed as percentage-point contributions to the NRR rate.)

**Diagnostic:** The delta (NRR-M - NRR-O) is the **Expansion Integrity Gap.** It shows how much of reported NRR comes from commercial motion (cross-sell, reactivation, pricing) rather than organic product expansion. A wide gap means NRR depends on sales execution more than product-led growth. That can be a sound strategy. The board should still know which one drives retention. SaaS Metrics Standards Board recommends the cohort method. Public SaaS companies report cohort-based NRR (NRR-M), so both forms use the cohort method and differ only in which expansion counts.

---

### Gross Revenue Retention (GRR)

**Definition:** The percentage of revenue retained from existing customers, excluding expansion revenue. Also known as Gross Dollar Retention.

**Calculation Methods:**

Two methods are widely used. The GASP Standard uses the **formula method** as canonical. Both run over the customers active at the start of the period.

**1. Formula Method (Canonical):**
```
GRR = (Beginning MRR - Contraction MRR - Churned MRR) / Beginning MRR × 100
```

**2. Cohort Method (Alternative):**
Compare the MRR of a cohort, using the lesser of beginning MRR or current MRR for each customer (this mathematically eliminates expansion while capturing shrinkage and churn).

```
GRR = Sum of min(Beginning MRR, Current MRR) per customer / Beginning MRR × 100
```

**Why they differ:** The cohort method nets each customer's movements within the period, so a customer who contracts and then expands back to their starting MRR shows no loss. The formula method counts every contraction and churn event as it happens, so it is equal to or lower than the cohort method. The formula method is canonical because it reads the contraction and churn events Net Revenue Retention (NRR) reads, keeping the two retention rates on one basis. It also needs no per-customer end-of-period snapshot. Report the cohort method as a labelled alternative.

**Time period:** The GASP Standard measures GRR over the **trailing 12 months**, as it does NRR.

**Annualisation:** If calculating over a shorter period, annualise by raising to the appropriate power:
- Monthly GRR annualised: `(Monthly GRR / 100) ^ 12 × 100`
- Quarterly GRR annualised: `(Quarterly GRR / 100) ^ 4 × 100`

GRR tops out at 100%, reached with zero churn and zero contraction, because it leaves expansion out.

**Benchmarks (per SaaS Capital 2025):**
- Below 80%: Severe retention problem
- 80-85%: Below average for most segments
- 85-90%: Average for SMB-focused businesses (Median for bootstrapped SaaS: 92%)
- 90-95%: Good, typical for mid-market
- 95%+: Excellent, typical for enterprise (90th percentile: 98%)

**Segment-specific (per SaaS Capital 2025):**
- SMB: 85%+ is good
- Mid-market/Enterprise: 90%+ is good
- High ACV Enterprise: 95%+ expected

GRR is reported per customer segment. Each customer counts in the segment held on the first day of the period, with every snapshot and event of theirs in the period.

**Usage and consumption:** GRR runs on the same MRR base as NRR, so a prepaid commitment counts in it. Usage above a commitment is [Consumption Revenue](finance.md#consumption-revenue) with no Revenue_Event, so it stays out of GRR in both directions: a customer who runs over a commitment every month reads 100% for as long as the commitment holds. The SaaS Metrics Standards Board recommends "excluding variable revenue from usage-based pricing in the GRR calculation". A pack of credits bought once or an automatic top-up is never in MRR and so never in GRR. Pay-as-you-go customers have no MRR and sit outside the cohort, as Snowflake keeps its on-demand customers outside its NRR. The consumption-revenue basis is [Consumption Net Revenue Retention](finance.md#consumption-net-revenue-retention).

**What it tells you:** The baseline health of your customer relationships, independent of upsell. Investors examine GRR alongside NRR because strong expansion can mask high churn.

**Sources:**
- [SaaS Metrics Standards Board: GRR](https://www.saasmetricsboard.com/gross-revenue-retention)
- [Wall Street Prep: Gross Revenue Retention](https://www.wallstreetprep.com/knowledge/gross-revenue-retention/)
- [ChartMogul: GRR](https://chartmogul.com/saas-metrics/grr/)

#### Dual-Lens Note

GRR measures revenue retained from existing customers and leaves expansion out. The Operating and Market forms of other metrics differ in which expansion classifications they count, so GRR has nothing to filter. One calculation serves internal planning and investor reporting.

---

### Logo Churn Rate (Customer Churn)

**Definition:** The percentage of customers lost in a period. Also called customer churn or logo churn.

**Formula:**
```
Logo Churn Rate = Customers lost in period / Customers at start of period × 100
```

**Who is counted:** The customers active on the first day of the period, the same cohort NRR and GRR follow. A customer lost in the period counts when they were a customer on that day, so the rate stays between 0% and 100%. A customer who joins and churns inside the period appears in [Churned Customers](#churned-customers) and sits outside this rate. So does a pay-as-you-go account with no subscription: it has nothing to cancel, so its loss shows in [Consumption Net Revenue Retention](finance.md#consumption-net-revenue-retention) as a year at zero. A customer whose only contract is [fixed-term revenue](../definitions.md#fixed-term-revenue) has no MRR and sits outside the rate as well, among neither the customers of day one nor the departures.

**Time period:** Monthly or annual basis. Always specify which.

**Benchmarks (Monthly, per OpenView/High Alpha 2024):**
- <1%: Good for established SaaS
- 1-2%: Acceptable
- 2-3%: Concerning
- >3%: Requires attention

**Benchmarks (Annual):**
- <5%: Excellent
- 5-7%: Good
- 7-10%: Average
- >10%: High churn

**By segment (per SaaS Capital 2025):**
- SMB: Higher churn is normal (3-5% monthly). SMB churn is ~8x higher than enterprise.
- Mid-market: 1-2% monthly typical
- Enterprise: <1% monthly expected

Logo Churn Rate is reported per customer segment. Each customer counts in the segment they held on the first day of the period.

**What it tells you:** How many customers are leaving, regardless of their value. Important for understanding customer experience separate from revenue impact.

**Logo vs Revenue Churn:** Logo churn counts customers equally. Revenue churn weights by value. Losing a few high-value customers may show low logo churn but high revenue churn.

**Sources:**
- [ChartMogul: Customer Churn](https://chartmogul.com/saas-metrics/customer-churn/)
- [ChurnZero: Churn Rate](https://churnzero.com/churnopedia/churn-rate/)
- [Maxio: Calculating Churn](https://www.maxio.com/saaspedia/calculating-churn-in-a-saas-business)

---

### Revenue Churn Rate

**Definition:** The percentage of MRR lost to churn and contraction in a period. Also called MRR Churn Rate.

**Formula:**
```
Revenue Churn Rate = (Churned MRR + Contraction MRR) / Beginning MRR × 100
```

**Who is counted:** The customers active on the first day of the period, the same cohort NRR, GRR and Logo Churn Rate follow. Churned MRR and Contraction MRR count when the customer was active on that day and Beginning MRR is the MRR those customers held on it, so the rate equals 100% less GRR over the same period and stays between 0% and 100%. MRR lost by a customer who joins inside the period appears in [Churned MRR](#churned-mrr) and [Contraction MRR](#contraction-mrr) and sits outside this rate.

This is gross revenue churn: it measures losses only, without netting against expansion. It is the canonical formula because it isolates the leakage.

**Note:** "Net Revenue Churn" (which subtracts expansion) can be calculated but conflates two distinct dynamics. Use NRR for the net view instead.

**Benchmarks (Monthly, per OpenView 2024):**
- <2%: Good
- 2-5%: Average
- >5%: High (average annual churn ~4.9% for B2B SaaS)

Revenue Churn Rate is reported per customer segment. Each customer counts in the segment they held on the first day of the period.

**What it tells you:** The revenue impact of churn. If revenue churn is lower than logo churn, you're losing smaller customers (often acceptable). If higher, you're losing larger customers (concerning).

**Sources:**
- [Wall Street Prep: Revenue Churn](https://www.wallstreetprep.com/knowledge/revenue-churn-mrr/)
- [ChartMogul: Revenue Churn](https://chartmogul.com/saas-metrics/revenue-churn/)
- [Maxio: MRR Churn](https://www.maxio.com/saaspedia/mrr-churn)

#### Dual-Lens: Revenue Churn (Churn-O) and Logo Churn (Churn-M)

Revenue Churn Rate and Logo Churn Rate (defined above) are the Operating and Market forms of the same underlying phenomenon: customer attrition.

**Operating Form: Revenue Churn Rate (Churn-O)**

MRR-weighted churn captures the economic impact of attrition. The formula is defined above: `(Churned MRR + Contraction MRR) / Beginning MRR × 100`.

**CEL Source:** `Revenue_Event` where `event_type` ∈ (`churn`, `contraction`)

**What it tells you:** The economic damage of attrition, which is why it is the operating form. Losing a $50K customer hits harder than losing a $500 customer.

**Market Form: Logo Churn Rate (Churn-M)**

Customer-count churn treats every logo equally. The formula is defined in the Logo Churn Rate section above: `Customers lost / Customers at start × 100`.

**CEL Source:** `Revenue_Event` where `event_type` = `churn` (full churn only. Contraction is not logo churn)

**What it tells you:** How many customers leave, counted the simple way investors benchmark, which is why it is the market form.

**Bridge:** Revenue Churn and Logo Churn are not additive. One measures dollars, the other measures logos. The diagnostic compares the two signals:
- **Churn-O high, Churn-M low →** Losing few but high-value customers (concentration risk)
- **Churn-M high, Churn-O low →** Losing many small customers (long-tail churn)
- Read the pattern by customer segment to see where retention work should go.

---

### NPS (Net Promoter Score)

**Definition:** A measure of customer loyalty based on likelihood to recommend.

**Origin:** Developed by Fred Reichheld, Bain & Company and Satmetrix (2003). Based on Harvard Business Review article "The One Number You Need to Grow."

**The Question:**
"How likely are you to recommend [product/company] to a friend or colleague?" (0-10 scale)

**Customer Categories:**
| Category | Score | Behaviour |
|----------|-------|----------|
| Promoters | 9-10 | Loyal, enthusiastic, will refer, drive growth |
| Passives | 7-8 | Satisfied but vulnerable, may switch to competitors |
| Detractors | 0-6 | Unhappy, high churn, 80%+ of negative word-of-mouth |

**Formula:**
```
NPS = % Promoters - % Detractors
```

Each percentage is a share of every respondent, so Passives count in the base and in neither percentage.

**Score Range:** -100 to +100

**Benchmarks (per Bain & Company, CustomerGauge 2025):**
- Below 0: More detractors than promoters
- 0-30: Average (B2B SaaS average: 36-41)
- 30-50: Good
- 50-70: Excellent (top performers)
- 70+: World class

**What it tells you:** A leading indicator of retention and growth. A falling NPS often shows churn risk before it reaches the revenue metrics, early enough to act. Bain & Company research links NPS to organic growth through referrals and reduced churn.

**Common mistakes:**
- Low response rates (<20% makes data unreliable)
- Survey fatigue from over-asking
- Not closing the loop with detractors
- Comparing across industries (benchmarks vary significantly)

**Sources:**
- [Bain & Company: Measuring Your Net Promoter Score](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/)
- [Wikipedia: Net Promoter Score](https://en.wikipedia.org/wiki/Net_promoter_score)
- [Qualtrics: Net Promoter Score Guide](https://www.qualtrics.com/en-au/articles/customer-experience/net-promoter-score/)

---

## Efficiency Metrics

### CAC (Customer Acquisition Cost)

**Definition:** The total cost to acquire a new customer.

**Formula:**
```
CAC = (Sales + Marketing spend in period) / New customers acquired in period
```

**Include:**
- Sales salaries and commissions (for new customer acquisition)
- Marketing salaries
- Advertising spend
- Marketing tools and software
- Events and content costs
- Trial/POC hosting costs

**Exclude:**
- Customer Success costs (retention, not acquisition)
- Costs for existing customer expansion
- General overhead (unless investor requires)

**Allocation:** If a salesperson splits time between new and existing customers (e.g., 70/30), allocate only the acquisition portion (70%) to CAC.

**By cost centre:** CAC can also be reported per cost centre, over all new customers: each row divides that centre's acquisition spend by every new customer in the period, so the rows sum to CAC.

**Timing:** For long sales cycles, consider lagged CAC: spend from 60-90 days ago / customers acquired today.

**What it tells you:** The investment required to acquire each customer.

**Benchmarks (per First Page Sage 2025):**
- SMB SaaS: $300-$1,000
- Mid-market: $1,000-$5,000
- Enterprise: $5,000-$50,000+
- Target LTV:CAC ratio: 3:1 or higher (see LTV:CAC Ratio)

**Common mistakes:**
- Excluding salaries (they're a real cost)
- Using wrong time period (customers acquired may not align with spend timing)
- Including Customer Success costs
- Mixing paid and organic (calculate separately for channel efficiency)

**Sources:**
- [Wall Street Prep: Customer Acquisition Cost](https://www.wallstreetprep.com/knowledge/customer-acquisition-cost-cac/)
- [Maxio: CAC Customer Acquisition Cost](https://www.maxio.com/saaspedia/cac-customer-acquisition-cost)
- [Paddle: Customer Acquisition Cost](https://www.paddle.com/resources/customer-acquisition-cost)

#### Operating Form: Fully Loaded CAC (CAC-O)

CAC-O includes all costs to make a customer productive: go-to-market spend plus implementation and onboarding. It is the full cost of turning a prospect into a customer who generates revenue. Implementation support during a trial or proof of concept is an activation cost: tag it `cost_function` = `implementation` and it counts in CAC-O and in the Activation Delta, outside the main CAC Include list.

**CEL Source:** `Cost_Event`
**ATL Inclusion:** `cost_function` ∈ (`gtm`, `implementation`, `onboarding`), the acquisition and activation lifecycle costs

**Formula:**
```
CAC-O = Total Cost (Acquisition + Activation lifecycle) / New Customers Acquired
```

**What it tells you:** The full investment required to get a customer generating value. It is the CAC to use in unit economics.

#### Market Form: GTM CAC (CAC-M)

CAC-M includes only go-to-market costs: sales and marketing spend. This matches the investor-comparable CAC used by KeyBanc, Benchmarkit and public SaaS benchmarks.

**CEL Source:** `Cost_Event`
**ATL Inclusion:** `cost_function` = `gtm` (all sales and marketing spend, the S&M basis investors use)

**Formula:**
```
CAC-M = S&M Spend / New Customers Acquired
```

**What it tells you:** The market-comparable acquisition cost used in LTV:CAC ratios and investor benchmarks.

#### Bridge: CAC-O ↔ CAC-M

**Reconciliation:**
```
CAC-O = CAC-M + Implementation_Cost_per_Customer + Onboarding_Cost_per_Customer
```

**Diagnostic:** The delta (CAC-O - CAC-M) is the **Activation Delta:** the cost of making customers productive, which S&M-based benchmarks leave out. A large Activation Delta means investor-comparable CAC understates what acquisition really costs. Implementation complexity, onboarding duration and services intensity drive it. SaaS Metrics Standards Board defines the Blended CAC Ratio as S&M-only (CAC-M). SaaS Capital and a16z recommend tracking fully loaded CAC (CAC-O) alongside for unit economics.

---

### LTV (Customer Lifetime Value)

**Definition:** The gross profit expected from a customer over their lifetime. Also known as CLV (Customer Lifetime Value) or CLTV.

**Formula:**
```
LTV = (ARPA × Gross Margin) / Revenue Churn Rate
```

Where:
- **ARPA** = Average Revenue Per Account (monthly)
- **Gross Margin** = typically 70-85% for SaaS
- **Revenue Churn Rate** = monthly churn rate

**Why gross margin:** LTV counts what a customer leaves after delivery costs, so revenue is multiplied by gross margin.

**What it tells you:** The upper bound of what you should spend to acquire a customer.

**Limitations:**
- Basic formula is optimistic (assumes linear churn)
- Doesn't account for expansion revenue (understates for high-NRR companies)
- Requires sufficient sample size for accuracy
- Consider applying 0.75x discount for conservatism

**Sources:**
- [ChartMogul: Customer Lifetime Value](https://chartmogul.com/saas-metrics/ltv/)
- [Baremetrics: Calculating LTV](https://baremetrics.com/academy/saas-calculating-ltv)
- [Wall Street Prep: Customer Lifetime Value](https://www.wallstreetprep.com/knowledge/lifetime-value-ltv/)

#### Operating Form: Contribution LTV (LTV-O)

LTV-O uses contribution margin: revenue minus every variable cost, including implementation, onboarding, support and customer success. It is the profit a customer contributes over their lifetime.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** All variable `cost_function` values per customer

**Formula:**
```
LTV-O = (ARPA × Contribution Margin) / Revenue Churn Rate
```
Where Contribution Margin = Revenue - COGS - Implementation - Onboarding - Support - Success Engineering costs.

**What it tells you:** The realistic lifetime profit from a customer after all variable delivery costs. The number to use for pricing and unit economics decisions.

#### Market Form: Gross Margin LTV (LTV-M)

LTV-M uses SaaS gross margin, revenue minus COGS only. This is the formula already defined above and matches investor benchmarks (the 3:1 LTV:CAC threshold uses this form).

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** `cost_function` = `infrastructure` only (COGS)

**Formula:**
```
LTV-M = (ARPA × Gross Margin) / Revenue Churn Rate
```

**What it tells you:** The investor-comparable lifetime value. The number used in LTV:CAC ratios reported to the board and in fundraising materials.

**Note:** The formula defined above in this section is LTV-M. The Operating Form (LTV-O) substitutes Contribution Margin for Gross Margin.

#### Bridge: LTV-O ↔ LTV-M

**Reconciliation:**
```
LTV-M - LTV-O = Variable Service Costs per Customer × Customer Lifetime
```
The gap is the lifetime profit consumed by variable service costs (implementation, onboarding, support, CS).

**Diagnostic:** The delta (LTV-M - LTV-O) is the **Contribution Leakage.** Large leakage means the business model depends on services that erode unit economics. It points to services that could be productised or onboarding that could be self-serve. The canonical LTV formula in investor contexts uses gross margin (LTV-M). This is what a16z, Bessemer and SaaS Capital reference. Contribution margin LTV (LTV-O) is recommended by growth equity investors for deeper unit economics analysis.

---

### LTV:CAC Ratio

**Definition:** The ratio of customer lifetime value to acquisition cost. Measures the return on investment from sales and marketing spend.

**Formula:**
```
LTV:CAC = LTV / CAC
```

Express as ratio (e.g., "3:1" or "3.0x").

**Benchmarks (per Optifai 2025, Wall Street Prep):**
- Below 1:1: Losing money on every customer
- 1:1 to 2:1: Breaking even or marginal, concerning to investors
- 3:1 to 4:1: Industry standard, healthy sustainable growth (Median B2B SaaS: 3.2:1)
- 4:1 to 5:1: Strong business model
- Above 5:1: Under-investing in growth; could be growing faster

**What it tells you:** Unit economics health. Are customers worth more than they cost to acquire?

**Important:** Higher is not always better. A very high ratio (5:1+) suggests you're leaving growth on the table by not investing enough in acquisition.

**Sources:**
- [Wall Street Prep: LTV/CAC Ratio](https://www.wallstreetprep.com/knowledge/ltv-cac-ratio/)
- [SaaS Capital: The CAC Ratio Revisited](https://www.saas-capital.com/blog-posts/the-cac-ratio-revisited/)
- [Corporate Finance Institute: LTV/CAC Ratio Template](https://corporatefinanceinstitute.com/resources/financial-modeling/ltv-cac-ratio-template/)

#### Operating Form: Contribution LTV:CAC (LTV:CAC-O)

LTV:CAC-O divides Contribution LTV by Fully Loaded CAC. Both sides carry the cost of making a customer productive: the numerator loses the variable service costs over the lifetime and the denominator gains implementation and onboarding.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** LTV-O margin costs (`infrastructure`, `support`, `success_engineering`, `implementation`, `onboarding`); CAC-O costs (`gtm`, `implementation`, `onboarding`)

**Formula:**
```
LTV:CAC-O = LTV-O / CAC-O
```

**What it tells you:** The return on acquisition spend after every variable cost of acquiring and serving a customer. The ratio to use for pricing, packaging and services investment decisions.

#### Market Form: Gross Margin LTV:CAC (LTV:CAC-M)

LTV:CAC-M divides Gross Margin LTV by GTM CAC. This is the ratio investors benchmark and the form the 3:1 threshold above assumes.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** LTV-M margin costs (`infrastructure` only); CAC-M costs (`gtm` only)

**Formula:**
```
LTV:CAC-M = LTV-M / CAC-M
```

**What it tells you:** The investor-comparable unit economics ratio reported to the board and in fundraising materials.

#### Bridge: LTV:CAC-O ↔ LTV:CAC-M

**Reconciliation:**
```
LTV:CAC-O = LTV:CAC-M × (LTV-O / LTV-M) × (CAC-M / CAC-O)
```
The two factors are the Contribution Leakage on the LTV side and the Activation Delta on the CAC side.

**Diagnostic:** The gap between LTV:CAC-M and LTV:CAC-O shows how much of the headline ratio depends on human delivery costs that S&M-based benchmarks leave out. A business at 3:1 on the market form and well under 2:1 on the operating form is buying growth with services effort. Report LTV:CAC-M for comparability and manage to LTV:CAC-O.

---

### CAC Payback Period

**Definition:** The number of months required to recover the cost of acquiring a customer. Also called "Months to Recover CAC" or "Time to Recover CAC."

**Formula:**
```
CAC Payback = CAC / (ARPA × Gross Margin)
```

Result in months.

**Why gross margin:** payback is measured on the margin each month returns. On revenue alone it reads shorter than it is.

**Benchmarks (per Benchmarkit 2025, KeyBanc 2024):**
- Under 12 months: Good, investor-friendly target (best-in-class)
- 12-18 months: Acceptable (Median 2024: 18-20 months)
- 18-24 months: Concerning for most segments
- Over 24 months: Requires attention

**By segment:**
- SMB: 8-12 months typical
- Mid-market: 14-18 months typical
- Enterprise: 18-24 months typical (longer sales cycles)

**What it tells you:** How many months of gross profit a new customer takes to repay what it cost to win. Payback sets how much cash growth ties up, so it limits how fast a company can grow on its own money.

**Sources:**
- [Wall Street Prep: CAC Payback Period](https://www.wallstreetprep.com/knowledge/cac-payback-period/)
- [Maxio: CAC Payback](https://www.maxio.com/saaspedia/cac-payback)
- [Corporate Finance Institute: CAC Payback Period](https://corporatefinanceinstitute.com/resources/valuation/cac-payback-period/)

#### Operating Form: Fully Loaded CAC Payback (CAC Payback-O)

CAC Payback-O recovers Fully Loaded CAC from contribution margin. Implementation and onboarding cost raise the amount to recover and variable service costs lower the monthly margin that recovers it.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** CAC-O costs (`gtm`, `implementation`, `onboarding`); GM-O costs (`infrastructure`, `support`, `success_engineering`, `implementation`, `onboarding`)

**Formula:**
```
CAC Payback-O = CAC-O / (ARPA × GM-O)
```

**What it tells you:** How long a customer really takes to pay back everything spent to win and activate it. The number for cash planning.

#### Market Form: GTM CAC Payback (CAC Payback-M)

CAC Payback-M recovers GTM CAC from SaaS gross margin. It matches the payback period Benchmarkit and KeyBanc report and the benchmarks above.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** CAC-M costs (`gtm` only); GM-M costs (`infrastructure` only)

**Formula:**
```
CAC Payback-M = CAC-M / (ARPA × GM-M)
```

**What it tells you:** The investor-comparable payback period used in benchmarks and board reporting.

#### Bridge: CAC Payback-O ↔ CAC Payback-M

**Reconciliation:**
```
CAC Payback-O = CAC Payback-M × (CAC-O / CAC-M) × (GM-M / GM-O)
```
ARPA is the same in both forms, so the gap comes from the Activation Delta and the Services Drag alone.

**Diagnostic:** A payback that looks healthy on the market form and runs months longer on the operating form means activation and service costs are tying up cash the S&M view does not show. The ratio CAC-O / CAC-M isolates the acquisition side; GM-M / GM-O isolates the delivery side.

---

### Gross Margin

**Definition:** Revenue minus cost of goods sold (COGS), as a percentage of revenue. Measures profitability after direct delivery costs.

**Formula:**
```
Gross Margin = (Revenue (GAAP) - COGS) / Revenue (GAAP) × 100
```

**Note:** Use GAAP-recognised revenue, not MRR/ARR. Gross Margin is a financial statement metric.

**Include in COGS** (ATL `cost_function` = `infrastructure`):
- Hosting/infrastructure costs (AWS, Azure, etc.)
- DevOps team costs that keep the service running
- Payment processing fees
- Third-party software for product delivery
- Capitalised software amortisation

**Exclude from COGS:**
- Customer Support and Customer Success teams (`cost_function` = `support`, `success_engineering`). These are subtracted in the Operating Form below, not in COGS.
- Implementation and onboarding (`cost_function` = `implementation`, `onboarding`). Also Operating Form.
- Sales & Marketing expenses (`gtm`)
- R&D (product development)
- G&A overhead

**COGS Test:** "Can customers still access and use the application if I don't pay this expense?" If no, include in COGS.

**Fully burdened:** COGS teams include all costs: wages, bonuses, payroll taxes, benefits, travel, training, internal tools.

The canonical Gross Margin is the Market Form (GM-M) below. Companies that allocate Support and CS to COGS in their financial statements should report that figure as GM-O (contribution margin), which is where those costs belong in GASP.

**Benchmarks (per CloudZero 2025, industry surveys):**
- Below 60%: Low, may indicate infrastructure-heavy or services-heavy business
- 60-70%: Moderate (Seed/Series A acceptable while scaling)
- 70-80%: Good, typical for SaaS (Most VCs require 70%+ for investment)
- 75-80%: Series B+ expected, attractive to investors
- 80-85%: Best-in-class (commands valuation premium)

**What it tells you:** How much of each dollar of revenue is available after delivery costs.

**Sources:**
- [The SaaS CFO: How to Calculate SaaS Gross Margin](https://www.thesaascfo.com/how-to-calculate-saas-gross-margin/)
- [CloudZero: SaaS Gross Margin](https://www.cloudzero.com/blog/saas-gross-margin/)
- [Drivetrain: SaaS Gross Margin](https://www.drivetrain.ai/strategic-finance-glossary/saas-gross-margin)

#### Operating Form: Contribution Margin (GM-O)

Contribution Margin is revenue minus every variable cost of serving customers. It shows what each customer earns after the costs that grow with the customer base.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** `cost_function` ∈ (`infrastructure`, `support`, `success_engineering`, `implementation`, `onboarding`)

**Formula:**
```
GM-O = (Revenue - COGS - Support - CS - Implementation - Onboarding) / Revenue × 100
```
Typical range: 50-70% for SaaS.

**What it tells you:** How much profit each customer generates after every variable delivery cost, which is why it is the operating form.

#### Market Form: SaaS Gross Margin (GM-M)

SaaS Gross Margin is revenue minus COGS only (hosting, infrastructure and payment processing). It matches financial statement reporting and investor benchmarks.

**CEL Source:** `Revenue_Event`, `Cost_Event`
**ATL Inclusion for costs:** `cost_function` = `infrastructure`

**Formula:**
```
GM-M = (Revenue - COGS) / Revenue × 100
```
Typical range: 70-85% for SaaS.

**What it tells you:** The market-comparable gross margin that investors expect at 70%+ for SaaS businesses.

**Note:** The canonical Gross Margin above equals GM-M. GM-O subtracts the human delivery costs (Support, CS, Implementation, Onboarding) that some companies allocate to COGS in their statements; GASP keeps them out of COGS so the two forms reconcile exactly through the bridge below.

#### Bridge: GM-O ↔ GM-M

**Reconciliation:**
```
GM-M = GM-O + (Support + CS + Implementation + Onboarding costs) / Revenue × 100
```

**Diagnostic:** The delta (GM-M - GM-O) is the **Services Drag:** the cost of running a customer operation that depends on people. A delta that declines over time points to more automation and self-serve adoption. SaaS Capital 2025 guidance on COGS allocation supports both approaches. VCs typically expect 70%+ SaaS gross margin (GM-M) while internal teams should track contribution margin (GM-O) for pricing and unit economics.

---

### Rule of 40

**Definition:** A heuristic that balances growth and profitability. A healthy SaaS company's growth rate plus profit margin should equal 40% or more.

**Formula:**
```
Rule of 40 = ARR Growth Rate (YoY %) + EBITDA Margin (%)
```

Where:
- **ARR Growth Rate** = (Current ARR - ARR 12 months ago) / ARR 12 months ago × 100
- **EBITDA Margin** = EBITDA / Revenue (GAAP) × 100

**Component definitions:**
- **ARR Growth Rate:** Year-over-year percentage change in ARR. Use ARR (not MRR or GAAP revenue) for consistency with SaaS valuation standards.
- **EBITDA Margin:** EBITDA as a percentage of GAAP revenue. EBITDA is the most common choice; FCF margin is an acceptable alternative but must be disclosed.

**Origin:** Coined by Brad Feld (2015), heard from a late-stage investor.

**Applicability:** Use when company reaches ~$1M MRR / $12M ARR. Not meaningful for early-stage startups.

**Examples of hitting 40%:**
- 60% growth + (-20%) margin = 40% (high growth, investing)
- 20% growth + 20% margin = 40% (balanced)
- 5% growth + 35% margin = 40% (mature, profitable)

**Benchmarks (per McKinsey, Meritech Capital 2024):**
- Below 20: Struggling (Median public SaaS Q1 2025: 12-15%)
- 20-40: Developing (Median mid-2024: 34%)
- 40+: Healthy balance of growth and profitability
- 60+: Elite (top quartile: 45%+ growth component)

**What it tells you:** Whether you're balancing growth and profitability appropriately. You can grow fast and lose money, or grow slow and be profitable, but the sum should hit 40.

**Limitations:**
- The "40" is arbitrary, not scientifically derived
- Should not be used as pass/fail
- Context matters (vertical vs horizontal, market conditions)

**Sources:**
- [Wall Street Prep: Rule of 40](https://www.wallstreetprep.com/knowledge/rule-of-40/)
- [The SaaS CFO: Rule of 40](https://www.thesaascfo.com/rule-of-40-saas/)
- [Corporate Finance Institute: Rule of 40](https://corporatefinanceinstitute.com/resources/valuation/rule-of-40/)

#### Dual-Lens Note

The Rule of 40 is a composite metric. Its dual-lens behaviour is inherited from its inputs:

- **Rule of 40-O** = ARR-O Growth Rate + Contribution Margin (GM-O)
- **Rule of 40-M** = ARR-M Growth Rate + EBITDA Margin

A company with 30% ARR growth and heavy implementation costs might report Rule of 40-M = 45 (healthy) while Rule of 40-O = 32 (below threshold). The gap shows whether the balance of growth and profitability holds once delivery costs are counted. No separate O/M inclusion rules are needed. Use the ARR and Gross Margin forms defined above. The formula at the head of this entry is Rule of 40-M and it is the one the standard compiles. Rule of 40-O is worked out from ARR-O and GM-O and has no compiled formula of its own.

---

## Summary Table

| Metric | Category | Primary Indicator Of |
|--------|----------|---------------------|
| MRR | Revenue | Business scale |
| MRR Growth Rate | Revenue | Growth velocity |
| Net New MRR | Revenue | Net movement, five components |
| Total Customers | Customer Count | Size of the base |
| New Customers | Customer Count | Acquisition in logos |
| NRR | Retention | Revenue sustainability |
| GRR | Retention | Customer relationship health |
| Logo Churn | Retention | Customer loss rate |
| NPS | Retention | Customer loyalty (leading) |
| CAC | Efficiency | Acquisition investment |
| LTV:CAC | Efficiency | Unit economics |
| CAC Payback | Efficiency | Cash efficiency |
| Gross Margin | Efficiency | Delivery efficiency |
| Rule of 40 | Efficiency | Growth/profit balance |

---

## Dual-Lens Reference

Core metrics serve two audiences. Operating forms are what management runs the business on and market forms match the benchmarks investors compare against. Both derive from the same [Commercial Event Ledger](../cel.md) using [Attribution Taxonomy Layer](../atl.md) tags.

| Metric | Operating (O) | Market (M) | Bridge Diagnostic |
|--------|--------------|------------|-------------------|
| ARR | ARR-O (excl. pricing/recontracting) | ARR-M (total reported) | Durability Gap |
| CAC | Fully Loaded CAC (CAC-O) | GTM CAC (CAC-M) | Activation Delta |
| NRR | Cohort NRR (NRR-O) | Account NRR (NRR-M) | Expansion Integrity Gap |
| LTV | Contribution LTV (LTV-O) | Gross Margin LTV (LTV-M) | Contribution Leakage |
| Churn | Revenue Churn Rate (Churn-O) | Logo Churn Rate (Churn-M) | Concentration vs Long-Tail |
| Gross Margin | Contribution Margin (GM-O) | SaaS Gross Margin (GM-M) | Services Drag |
| GRR | No O/M distinction. Uniform | n/a | n/a |
| Rule of 40 | Inherited from ARR-O + GM-O | Inherited from ARR-M + EBITDA | n/a |

For full CEL event classes and ATL tag definitions, see [Commercial Event Ledger](../cel.md) and [Attribution Taxonomy Layer](../atl.md).

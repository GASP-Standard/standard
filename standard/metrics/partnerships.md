# Partnerships & Channel Metrics

Metrics for measuring partner ecosystem performance and channel revenue.

---

## Partner Portfolio

### Total Active Partners

**Definition:** Number of partners actively engaged in the programme.

**Formula:**
```
Active Partners = Partners with activity in trailing 12 months
```

**Activity:** Deals registered, deals closed, certifications maintained or engagement threshold met.

A partner's status moves to active when it meets one of these, so the count reads the partner status flag.

Total Active Partners is reported per partner type.

**What it tells you:** Size of the active partner ecosystem.

---

### Partner Tier Distribution

**Definition:** Breakdown of partners by programme tier.

**Tiers (typical):**
- Registered / Affiliate
- Silver / Select
- Gold / Premier
- Platinum / Elite

The first name in each pair is the canonical `partner_tier` value.

**Formula:**
```
Tier Distribution = Partners in tier / Total partners × 100
```

Partner Tier Distribution is reported per tier: one share for each tier, with the shares summing to 100%.

**What it tells you:** A rising share in the Gold and Platinum tiers means more partners are reaching the upper levels of the programme.

---

### Partner Activation Rate

**Definition:** Percentage of recruited partners who become productive.

**Formula:**
```
Activation Rate = Partners recruited in period now active / Partners recruited in period × 100
```

A recruited partner becomes active once productive: a first deal registered or closed, or the engagement threshold met. Count activation at period end for the partners recruited in the period.

**Benchmarks:**
- Below 20%: Low activation
- 20-40%: Average
- 40-60%: Good
- Above 60%: Strong enablement

**What it tells you:** Partner onboarding and enablement effectiveness.

---

### Partner Churn Rate

**Definition:** The percentage of partners active at period start who left the programme in the period.

**Formula:**
```
Partner Churn Rate = Partners active at start of period who left in the period / Active partners at start of period × 100
```

**Who is counted:** The partners active on the first day of the period. A partner counts when they were active on that day and their churn date falls in the period, so the rate stays between 0% and 100%. A partner activated inside the period who leaves in it sits outside this rate.

Partner Churn Rate is reported per partner tier and per partner type. Each partner counts in the tier and the type held on the first day of the period.

**What it tells you:** Partner programme health and competitiveness.

---

## Partner Revenue

### Partner-Sourced Revenue

**Definition:** Revenue from deals originated by partners.

**Formula:**
```
Partner-Sourced Revenue = Sum of closed revenue where partner = source
```

Partner-Sourced Revenue is reported per partner type, read from the type of the partner on the deal.

**What it tells you:** Partner contribution to new business.

---

### Partner-Influenced Revenue

**Definition:** Revenue from deals where partners were involved (but may not have originated).

**Formula:**
```
Partner-Influenced Revenue = Sum of closed revenue where partner = involved
```

Partner-Influenced Revenue is reported per partner type, read from the type of the partner on the deal.

**What it tells you:** Total partner impact on revenue.

---

### Channel Revenue Percentage

**Definition:** Partner-sourced revenue as a percentage of total recognised (GAAP) revenue.

**Formula:**
```
Channel % = Partner-sourced revenue / Total revenue × 100
```

**Benchmarks:**
- Below 10%: Direct-dominant model
- 10-30%: Developing channel
- 30-50%: Balanced model
- Above 50%: Channel-dominant model

---

### Partner Revenue Growth

**Definition:** Year-over-year growth in partner-sourced revenue.

**Formula:**
```
Growth = (Partner revenue this year - Partner revenue last year) / Partner revenue last year × 100
```

---

### Average Partner Revenue

**Definition:** Average revenue per active partner.

**Formula:**
```
Average Partner Revenue = Total partner revenue / Active partners
```

Total partner revenue is Partner-Influenced Revenue: closed revenue on every deal with a partner involved, partner-sourced deals included.

Average Partner Revenue is reported per partner type: the revenue on deals with a partner of the type over the active partners of the type. The reseller row is revenue per reseller.

**What it tells you:** How much partner-influenced revenue each active partner brings, so adding partners who close nothing pulls it down.

---

## Deal Flow

### Partner Deal Registration Volume

**Definition:** Number of deals registered by partners.

**Formula:**
```
Deal Registrations = Count of partner-registered deals in period
```

---

### Deal Registration-to-Close Rate

**Definition:** Percentage of registered deals that close.

**Formula:**
```
Registration-to-Close = Closed deals / Registered deals × 100
```

**Benchmarks:**
- Below 20%: Low quality or poor follow-through
- 20-35%: Average
- Above 35%: Good

---

### Partner Win Rate

**Definition:** Win rate on partner-involved opportunities.

**Formula:**
```
Partner Win Rate = Partner deals won / (Partner deals won + Partner deals lost) × 100
```

Compare to direct win rate to assess partner effectiveness.

---

### Partner Deal Size

**Definition:** Average deal size for partner-sourced deals.

**Formula:**
```
Partner Deal Size = Partner-sourced revenue / Partner deals closed
```

Compare to direct deal size.

---

### Partner Sales Cycle

**Definition:** Median sales cycle for registered partner deals that closed won in the period, from registration to close.

**Formula:**
```
Partner Sales Cycle = Median of (Close date - Registration date) for partner deals
```

Compare to direct sales cycle.

---

## Partner Engagement

### Partner Portal Engagement

**Definition:** Partner activity in partner portal/systems.

**Metrics:**
- Portal logins per partner
- Content downloads
- Training modules accessed
- Deal registrations submitted

---

### Certification Rate

**Definition:** Percentage of partners with current certifications.

**Formula:**
```
Certification Rate = Certified partners / Active partners × 100
```

**Target:** >80% for technical partners

---

### Training Completion

**Definition:** Percentage of partners completing required training.

**Formula:**
```
Training Completion = Partners completing training / Partners enrolled × 100
```

---

### Joint Marketing Activities

**Definition:** Number of co-marketing activities with partners.

**Activities:** Webinars, events, content, campaigns.

**Formula:**
```
Joint Activities = Count of co-marketing activities in period
```

---

### Partner NPS

**Definition:** Net Promoter Score from partner satisfaction surveys.

**Formula:**
```
Partner NPS = % Promoters - % Detractors
```

**What it tells you:** Partner satisfaction with the programme.

---

## Partner Economics

### Partner Margin / Commission

**Definition:** Compensation paid to partners.

**Formula:**
```
Partner Margin = Partner compensation / Partner-sourced revenue × 100
```

---

### Cost of Partner Acquisition

**Definition:** Cost to recruit and onboard a new partner.

**Formula:**
```
Cost of Partner Acquisition = Partner programme costs / New partners recruited
```

---

### Partner Lifetime Value

**Definition:** Expected revenue from a partner over its lifetime.

**Formula:**
```
Partner LTV = Average annual partner revenue / Partner churn rate
```

Average annual partner revenue is Average Partner Revenue measured over a 12-month period.

---

### Partner ROI

**Definition:** Return on investment in partner programme.

**Formula:**
```
Partner ROI = (Partner-sourced revenue - Partner programme costs) / Partner programme costs × 100
```

---

## Partner Types

Track metrics separately by partner type. The `partner_type` field holds one of six values: `reseller`, `referral`, `technology`, `system_integrator`, `managed_service_provider` and `other`, which takes affiliates, OEM partners and any type a programme adds. Total Active Partners, Partner-Sourced Revenue, Partner-Influenced Revenue, Average Partner Revenue and Partner Churn Rate are each reported per partner type.

The five types below are groupings with a focus and a key metric each. Revenue per reseller is the reseller row of Average Partner Revenue. The other four key metrics come from the partner system or the product and have no formula in the standard.

### Resellers
- Focus: Revenue sourced, deal flow, margin
- Key metric: Revenue per reseller

### Referral Partners
- Focus: Lead volume, conversion, referral fees
- Key metric: Referrals per partner

### Technology Partners (Integrations)
- Focus: Integration usage, co-sell, marketplace
- Key metric: Customers using integration

### System Integrators (SIs)
- Focus: Implementation capacity, project revenue, customer success
- Key metric: Implementations delivered

### Managed Service Providers (MSPs)
- Focus: Managed seats, recurring revenue, retention
- Key metric: Seats under management

---

## Marketplace (if applicable)

### Marketplace Revenue

**Definition:** Revenue transacted through marketplace (AWS, Azure, etc.).

**Formula:**
```
Marketplace Revenue = Sum of marketplace transactions
```

Marketplace deals are closed-won opportunities whose `channel` is `marketplace`.

---

### Marketplace as % of Revenue

**Definition:** Marketplace contribution to total revenue.

**Formula:**
```
Marketplace % = Marketplace revenue / Total revenue × 100
```

---

### Marketplace Listings Performance

**Definition:** Performance of product listings.

**Metrics:**
- Listing views
- Trial starts
- Conversions
- Reviews/ratings

---

## Summary Table

| Metric | Type | Primary Indicator Of |
|--------|------|---------------------|
| Active Partners | Portfolio | Ecosystem size |
| Partner Activation Rate | Portfolio | Enablement effectiveness |
| Partner-Sourced Revenue | Revenue | Channel contribution |
| Channel % | Revenue | Business model mix |
| Deal Registration-to-Close | Deal Flow | Partner effectiveness |
| Partner Win Rate | Deal Flow | Partner quality |
| Certification Rate | Engagement | Partner investment |
| Partner NPS | Engagement | Programme health |
| Partner ROI | Economics | Programme efficiency |

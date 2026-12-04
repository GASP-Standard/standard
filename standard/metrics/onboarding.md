# Customer Onboarding Metrics

Metrics for measuring customer onboarding effectiveness and time to value.

Wyzowl's research puts the churn reduction from effective onboarding at up to 67%. Of the metrics below, Time to First Value (TTFV) and Onboarding-to-Active Rate (Activation Rate) track retention most closely.

---

## Time Metrics

### Time to First Value (TTFV)

**Definition:** Time from contract start to the customer's first meaningful value milestone.

**Formula:**
```
TTFV = Median of (First value milestone date - Contract start date)
```

**First value milestone (examples):**
- First successful transaction processed
- First report generated
- First integration completed
- First core workflow executed

**Benchmarks (per Userpilot 2024 data):**

| Model | TTFV Target |
|-------|-------------|
| PLG/Self-serve | ~1.5 days (median: 1 day 2 hours) |
| SMB with implementation | 1-2 weeks |
| Mid-market | 2-4 weeks |
| Enterprise | 4-12 weeks |

**By industry:**
- CRM/Sales tools: Faster (simpler onboarding)
- Insurance/Martech: Longer (complex products)

**By growth model:**
- Sales-led: Slightly faster (paid upfront, motivated)
- Product-led: Longer (free trials attract less committed users)

**What it tells you:** How quickly customers realise value, which feeds directly into retention.

**Sources:**
- [Userpilot: Time-to-Value Benchmark Report 2024](https://web.archive.org/web/20260314223928/https://userpilot.com/blog/time-to-value-benchmark-report-2024/)
- [Userpilot: SaaS Product Metrics](https://userpilot.com/saas-product-metrics/)

---

### Time to Go-Live

**Definition:** Time from contract to production deployment.

**Formula:**
```
Time to Go-Live = Median of (Go-live date - Contract start date)
```

---

### Time to Full Adoption

**Definition:** Time from contract to using all purchased features/modules.

**Formula:**
```
Time to Full Adoption = Median of (Full adoption date - Contract start date)
```

**What it tells you:** How long until customers are fully using what they paid for.

---

### Onboarding Duration

**Definition:** Time from onboarding start to onboarding completion, for onboardings completed in the period.

**Formula:**
```
Onboarding Duration = Median of (Onboarding complete date - Onboarding start date)
```

---

## Completion Metrics

### Onboarding Completion Rate

**Definition:** Percentage of customers who complete the onboarding programme.

**Formula:**
```
Completion Rate = Customers completing onboarding / Customers starting onboarding × 100
```

Both counts come from the same period: onboardings completed in it over onboardings started in it.

**Benchmarks:**
- Below 70%: Low, investigate friction points
- 70-85%: Average
- 85-95%: Good
- Above 95%: Excellent

**What it tells you:** How many customers who start onboarding finish it, with a rate below 70% pointing at friction worth investigating.

---

### Onboarding Milestone Completion Rate

**Definition:** Percentage of due onboarding milestones that customers reach.

**Formula:**
```
Onboarding Milestone Completion Rate = Milestones reached / Milestones due × 100
```

Count the milestones due in the period and how many of them were reached by period end. Track each milestone separately to identify drop-off points.

**Typical milestones:**
1. Kickoff (`kickoff`)
2. First value (`first_value`)
3. Go-live (`go_live`)
4. Full adoption (`full_adoption`)

These are the canonical `onboarding_milestone` values. Data import, configuration, integration and training usually fall between kickoff and go-live. Teams whose onboarding tool records them can track them as sub-steps.

**What it tells you:** Where customers stall, when read per milestone.

---

### On-Time Completion Rate

**Definition:** Percentage of customers completing onboarding within target timeframe.

**Formula:**
```
On-Time Rate = Customers completing on time / Total customers completing × 100
```

**Target:** >80%

---

## Engagement Metrics

### Onboarding Engagement Score

**Definition:** Level of customer engagement during onboarding, as the average engagement score of the onboardings in progress.

**Components:**
- Attendance at scheduled sessions
- Response time to onboarding team
- Completion of assigned tasks
- Login frequency during onboarding

**Formula:**
```
Engagement Score (per onboarding) = Weighted average of engagement indicators (0-100)
Onboarding Engagement Score = Average engagement score of onboardings in progress at period end
```

Each team sets its own weights, so the score for one onboarding is built upstream and lands on the onboarding record as one number from 0 to 100. The Onboarding Engagement Score is the average of that number across the onboardings still in progress at period end. A period that ends with no onboarding in progress has no value.

**Sources:**
- [Gainsight: Measure weights in scorecards](https://support.gainsight.com/docs/measure-weights-in-scorecards)
- [Vitally: Health scores](https://docs.vitally.io/en/articles/9901284-health-scores)

**What it tells you:** Customer investment in onboarding success.

---

### Session Attendance Rate

**Definition:** Percentage of scheduled onboarding sessions attended.

**Formula:**
```
Attendance Rate = Sessions attended / Sessions scheduled × 100
```

A session counts as attended when at least one customer attendee is recorded.

**Target:** >90%

---

### Task Completion Rate

**Definition:** Percentage of assigned onboarding tasks completed by customer.

**Formula:**
```
Task Completion = Tasks completed / Tasks assigned × 100
```

**What it tells you:** Customer follow-through on their responsibilities.

---

## Quality Metrics

### Onboarding CSAT

**Definition:** Customer satisfaction with the onboarding experience.

**Formula:**
```
Onboarding CSAT = Positive ratings / Total ratings × 100
```

Surveyed at onboarding completion. Positive means 4 or 5 on a 5-point scale.

**Benchmarks:**
- Below 80%: Investigate pain points
- 80-90%: Average
- Above 90%: Good
- Above 95%: Excellent

---

### Onboarding NPS

**Definition:** Net Promoter Score specifically for onboarding experience.

**Formula:**
```
Onboarding NPS = % Promoters - % Detractors
```

**What it tells you:** Whether customers would recommend the onboarding they went through, apart from the product.

---

### Implementation Quality Score

**Definition:** Assessment of implementation completeness and correctness, as the average quality score of the onboardings completed in the period.

**Components:**
- Configuration accuracy
- Data quality post-migration
- Integration health
- User setup completeness

**Formula:**
```
Implementation Quality Score = Average quality score of onboardings completed in period
```

Each onboarding is assessed against these components when it completes and the result lands on the onboarding record as one score from 0 to 100. Each team sets its own weights. The Implementation Quality Score is the average of that score across the onboardings completed in the period.

**What it tells you:** Whether implementations are configured to work in production.

---

## Efficiency Metrics

### Onboardings per Resource

**Definition:** Number of onboardings handled per implementation resource.

**Formula:**
```
Onboardings per Resource = Completed onboardings / Implementation headcount
```

**What it tells you:** How many onboardings each implementation person completes, which sets how many the team can take on.

---

### Cost per Onboarding

**Definition:** Total onboarding cost divided by customers onboarded.

**Formula:**
```
Cost per Onboarding = Total onboarding team cost / Customers onboarded
```

**What it tells you:** What it costs to bring one customer through onboarding, to set against what that customer pays.

---

### Time Spent per Onboarding

**Definition:** Total hours invested per customer onboarding.

**Formula:**
```
Hours per Onboarding = Total onboarding hours / Customers onboarded
```

**Benchmarks:**
- Self-serve/digital: 0-2 hours
- SMB: 5-15 hours
- Mid-market: 20-50 hours
- Enterprise: 50-200+ hours

---

## Outcome Metrics

### Onboarding-to-Active Rate (Activation Rate)

**Definition:** Percentage of onboarded customers who become actively engaged.

**Formula:**
```
Activation Rate = Active customers post-onboarding / Customers completing onboarding × 100
```

A customer counts as active once it has an activation date: the date it first met the product's usage threshold (its "aha moment").

**Benchmarks (Userpilot 2024 data):**
- Average across SaaS: 37.5%
- PLG companies: 34.6%
- Sales-led companies: 41.6%

**By company size:**
- $1-5M ARR: 41.6%
- $5-10M ARR: 36.9%
- $10-50M ARR: 17.6%
- $50M+ ARR: 43.1%

**Target:** Varies by model. For managed onboarding (enterprise), aim for >90%. For PLG/self-serve, 40%+ is strong.

**What it tells you:** Whether onboarding turns into real product usage.

**Sources:**
- [Userpilot: User Activation Rate Benchmark 2024](https://web.archive.org/web/20260416112354/https://userpilot.com/blog/user-activation-rate-benchmark-report-2024/)
- [Userpilot: Activation Metrics for SaaS](https://userpilot.com/blog/activation-metrics-saas/)

---

### 30-Day Retention (Post-Onboarding)

**Definition:** Percentage of customers still active 30 days after onboarding completion.

**Formula:**
```
30-Day Retention = Customers active at day 30 / Customers completing onboarding × 100
```

**Target:** >95%

**What it tells you:** Whether customers stay once onboarding ends, with the 95% target allowing one in twenty to leave in the first 30 days.

---

### Onboarding Cohort Churn

**Definition:** Churn rate segmented by onboarding characteristics.

**Analysis dimensions:**
- Onboarding duration (fast vs slow)
- Onboarding completeness (full vs partial)
- Engagement level during onboarding

**What it tells you:** How onboarding experience predicts retention.

---

### Feature Adoption at Go-Live

**Definition:** Percentage of available features being used at go-live.

**Formula:**
```
Feature Adoption = Features in use / Total features available × 100
```

Measured as a snapshot at the go-live milestone.

**What it tells you:** Whether customers are set up to use the whole product.

---

## Summary Table

| Metric | Type | Primary Indicator Of |
|--------|------|---------------------|
| Time to First Value | Time | Speed to value realisation |
| Time to Go-Live | Time | Implementation speed |
| Onboarding Completion Rate | Completion | Programme effectiveness |
| On-Time Completion | Completion | Timeline predictability |
| Onboarding CSAT | Quality | Experience quality |
| Cost per Onboarding | Efficiency | Unit economics |
| Onboarding-to-Active Rate | Outcome | Activation success |
| 30-Day Retention | Outcome | Post-onboarding stickiness |

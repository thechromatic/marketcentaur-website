---
title: "How to Run a CRM Health Check in One Week"
description: "A one-week CRM health check: test data quality, pipeline stages, ownership, automations and reporting, then fix the five issues that cost the most."
date: 2027-01-14
category: Sales and RevOps
summary: "A CRM health check tests whether your system can be trusted for selling and forecasting. In one week, pull a sample of records, score data quality, compare pipeline stages with how deals really move, check owners and follow-ups, test automations and reports, then fix the five problems that cost the most and give each an owner."
seo_title: "How to Run a CRM Health Check (One-Week Plan)"
helps_offer: practices/sales-revops#crm-health-check
helps: "We run this health check for you in one to two weeks: configuration, data quality, lifecycle stages, pipeline and reporting, and you get a prioritised fix plan your team can work through."
helps_tool: /website-enquiry-readiness
---

Most CRMs drift. Contacts change jobs, deals sit in stages nobody uses, automations fire on fields that were renamed a year ago, and the forecast slowly becomes a guess. Nobody decides to let this happen; it is the default when no one owns the system.

The cost is real. In Validity's 2025 survey of 602 CRM users, 37% said they had lost revenue as a direct result of poor data quality ([Validity](https://validity.com/resource-center/the-state-of-crm-data-management-in-2025)). In the company's 2024 survey of 631 CRM administrators, 48% had noticed customer data decaying faster over the previous year, and 35% were not sure who was responsible for data accuracy ([Validity, 2024 report](https://validity.com/wp-content/uploads/2024/05/The-State-of-CRM-Data-Management-in-2024.pdf)).

A health check is the way back. It needs a week, a sample of records and honest answers to six questions, not a new platform.

## What is a CRM health check?

A CRM health check is a structured review of whether your CRM can be trusted for the three jobs it exists to do: telling salespeople who to contact next, showing managers what is in the pipeline, and giving leadership a forecast they can plan around. It looks at data, process, people and tooling together, because a problem in one usually shows up in another.

It ends with a short list of fixes, ranked by cost and effort, each with an owner and a date.

## Why does it matter more now that teams use AI?

AI features in CRMs, from suggested next steps to drafted emails and forecast scoring, read the same records your team does. If those records are incomplete or duplicated, the AI repeats the mistakes faster and with more confidence.

Salesforce's 2026 State of Sales report, based on 4,050 sales professionals in 22 countries, found that reps spend about 40% of an average week selling and 60% on other work ([Salesforce](https://www.salesforce.com/en-us/wp-content/uploads/sites/4/documents/reports/sales/salesforce-state-of-sales-report-2026.pdf)). Among teams already using AI agents, 46% said data quality issues were hurting their sales, with manual errors and duplicates named as the top problems.

## What should the health check cover?

Six areas, each with a simple test you can run on a sample. Pull 100 recent contacts and 50 open deals at random; that is enough to see patterns without a data team.

| Area | The question | A quick test | A healthy sign |
|---|---|---|---|
| 1. Data quality | Are records complete, current and unique? | Check the sample for missing email, company, role and source; search for duplicates by email and company name | Few gaps in the fields your team actually uses; duplicates are rare and merged quickly |
| 2. Pipeline stages | Do stages match how deals really move? | Compare each open deal's stage with its last activity and next step | Every stage has a clear entry rule; few deals have sat unchanged for months |
| 3. Ownership and follow-up | Does every lead and deal have an owner and a next step? | Count records with no owner, no next task or no activity in 30 days | Unowned records are near zero; new enquiries are followed up the same day |
| 4. Automations and integrations | Do workflows still do what people think? | List every active workflow and integration; trigger the five most important with a test record | Each automation has a named owner and a purpose; none fire on retired fields |
| 5. Reporting and forecast | Do people trust the numbers? | Ask three managers which dashboard they use and whether they check it against a spreadsheet | One agreed pipeline view; no shadow spreadsheets for the forecast |
| 6. Adoption | Do people use the CRM as the record? | Compare a week of sent email and meetings with what was logged | Most customer activity is logged automatically or within a day |

The data-quality test usually finds the most. Missing, incomplete, incorrect, expired and duplicate data were all reported by roughly half or more of the administrators in Validity's 2024 survey. Treat that as a reason to look, not as a figure for your own system; your sample will tell you your own numbers.

## How do you run it in one week?

Five working days, an hour or two each.

1. **Day 1: Agree the purpose and pull the sample.** Write down the three decisions the CRM must support (for example: who to call today, which deals will close this quarter, which campaigns produce revenue). Export the random sample of contacts and deals and the list of active workflows and integrations.
2. **Day 2: Score data quality.** Mark which key fields are missing, out of date or duplicated, and count the gaps by field. Fields nobody fills in are candidates for removal, not enforcement.
3. **Day 3: Walk the pipeline.** Go through ten open deals each with two salespeople. Ask what stage each deal is really at and what happens next. Where the answer differs from the CRM, find out why.
4. **Day 4: Test automations and reports.** Run a test record through the lead-capture and assignment workflows. Check that website enquiries arrive with source and owner, and how long the first follow-up takes. Ask managers to show you the report they rely on and where they double-check it.
5. **Day 5: Rank the fixes and assign owners.** List every issue, estimate its cost (lost leads, wasted hours, wrong forecasts) and the effort to fix it, and pick the top five. Give each a named owner and a date. Schedule a 30-minute check in one month.

A week finds the problems and fixes the quick ones; a migration or new stage model gets its own plan.

## Which problems should you fix first?

In our experience (this is opinion, drawn from the systems we review), the fixes that pay back fastest are rarely technical:

- **Lead response and ownership.** Fix assignment rules and set a same-day follow-up standard before anything else. Our guide to [which processes to automate first](/insights/which-processes-to-automate-first) helps judge this kind of task.
- **Stage definitions.** Write one sentence per stage saying what must be true to enter it. This usually improves the forecast more than a new dashboard.
- **Duplicates and dead records.** Merge duplicates in batches, set a matching rule to stop new ones, and archive long-inactive contacts.
- **Required fields.** Require the few fields that drive decisions, at the right stage, and remove the rest.
- **Activity capture.** Turn on email and calendar sync where your privacy rules allow it.

If the leak starts before the CRM, with website visitors who never enquire, our free [website enquiry readiness check](/website-enquiry-readiness) is a quick way to find out where.

## How often should you repeat it?

Run the full check once or twice a year and a light version every quarter, with the same six questions. Between checks, track duplicate rate, deals with no next step and time to first follow-up, so you see drift before it shows in the forecast. And make one named person accountable for CRM health; when everyone owns the data, nobody does.

If you want help, our [CRM Health Check](/practices/sales-revops#crm-health-check) in the Sales & RevOps practice covers data, pipeline, automations and reporting, with every finding reviewed by a person and a ranked fix list your team can act on. Where the fixes involve automated follow-up or a website assistant that logs enquiries straight into the CRM, see our [conversational AI practice](/practices/conversational-ai).

## FAQ

### How long does a CRM health check take?

A focused check on a sample of records takes about a week of part-time effort. Fixing what it finds takes longer, so rank the fixes and start with the five that cost the most.

### Do we need to clean every record before using AI features?

No. Start with the fields and records the AI feature actually uses, such as open deals and active contacts, and set rules that stop new problems. Older, inactive records can be archived or cleaned in batches.

### Which CRMs does this apply to?

All of them, including a spreadsheet. The tests check data, process and ownership, not a specific product's features.

### What is a reasonable duplicate rate?

There is no universal benchmark. Measure your own rate on a random sample, set a matching rule to prevent new duplicates, and track whether the rate falls from one quarterly check to the next.

### Who should own CRM health?

One named person, usually in sales operations or the sales manager in a smaller team, with authority to change fields, stages and workflows. Salespeople own the accuracy of their own records.

Every engagement is scoped and quoted after a short call, so the work matches your CRM, your team and the fixes that matter most.

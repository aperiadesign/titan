# P#C2 — Mastercard Merchant Score Increase vs. Baseline

Release: MVP · Aggregations used: A4 (Score Level) · Re-alert rules: Rules · Work item: User Story 152856 · Back to Mastercard Parameters

Parameter Group: Brand

Subgroup: Score Movement

## What it Discovers

P#C2 identifies merchants whose Mastercard Merchant Score over the Trailing 24 Hours is significantly higher than their own recent average. Like a FICO score, the MC Score is built to move slowly with normal activity, so a sharp rise against the merchant's own history means Mastercard is seeing something different. Comparing each merchant to itself makes P#C2 fair for merchants that always score high and those that always score low.

## Additional Information

The Point Increase is displayed in the MC Score Δ | P#C2 column of the Alerted Merchants Grid. Hovering shows the Trailing 24 Hours MC Average Score, the Baseline Period MC Average Score, the Baseline Period and Days Covered.

## Prerequisites

The Mastercard Merchant Score feed is active. At least one prior day of MC Scores; a merchant with no prior day does not alert on P#C2. The baseline uses the days available, up to the Baseline Period.

## Re-Alert

Yes. The merchant re-alerts in a later Mastercard File Cycle the same Report Date if the Actual Indicator reaches the Actual Indicator at its most recent alert or re-alert plus the re-alert increment. Values from refreshes in between do not count.

## Parameter Configuration

| Input | Type | Required | Example |
|---|---|---|---|
| Parameter Setting: Baseline Period | Prior 7, 30, 60 or 90 Days (each means "up to") | Yes (default: Prior 30 Days) | Prior 30 Days |
| Parameter Indicator | Point Increase (whole number) | Yes | 40 |
| Parameter Threshold | Minimum Trailing 24 Hours MC Average Score | No | 500 |
| Re-alert increment | Point Increase (whole number) | No (leave blank for no re-alert) | 15 |

The Parameter Setting for Baseline Period decides which history the merchant is compared with; the Parameter Indicator decides how big the increase must be.

## How it Works

P#C2 takes the merchant's Trailing 24 Hours MC Average Score (the average of its last 4 MC Cycle Closes) and subtracts its MC Average Score for the chosen Baseline Period (the average of its MC Report Date Closes over Prior 7, 30, 60 or 90 Days, which never includes Today). If the Point Increase meets or exceeds the Parameter Indicator, the merchant is a candidate to alert. If a Parameter Threshold is set, the Trailing 24 Hours MC Average Score must also meet or exceed that score, so a low-risk merchant rising from 150 to 200 does not alert.

Edge cases: a Prior 30 Days baseline means up to 30 days. If the merchant has only 12 Days Covered, the average divides by 12 and the UI shows 12 of 30. If there is no prior day at all, the Actual Indicator is Null and P#C2 does not alert; P#C1 and P#C5 still watch these merchants.

## Formulas

- Trailing 24 Hours MC Average Score (A4): sum of the last 4 MC Cycle Closes ÷ 4
- Baseline Period MC Average Score (A4): sum of MC Report Date Closes in the Baseline Period ÷ Days Covered
- Actual Indicator: Trailing 24 Hours MC Average Score − Baseline Period MC Average Score (points)
- Actual Threshold: Trailing 24 Hours MC Average Score

## Examples

Parameter Inputs

| Parameter Setting | Parameter Indicator | Parameter Threshold |
|---|---|---|
| Baseline Period = Prior 30 Days | 40 points | 500 |

Results

| Element | Merchant A | Merchant B |
|---|---|---|
| Last 4 MC Cycle Closes | 735, 740, 745, 748 | 608, 611, 609, 612 |
| Trailing 24 Hours MC Average Score | 742 | 610 |
| Prior 30 Days MC Average Score (30 of 30 Days Covered) | 694 | 590 |
| Actual Indicator | 48 ✅ | 20 ❌ |
| Actual Threshold | 742 ✅ | 610 ✅ |
| Result | Alerts | Does not alert |

- Merchant A: 742 − 694 = 48 points. 48 ≥ 40 and 742 ≥ 500, so the merchant alerts.
- Merchant B: 610 − 590 = 20 points. 20 is below 40, so the merchant does not alert, even though it passes the threshold.

Why the Baseline Period matters: if the client had chosen Prior 7 Days and Merchant A's Prior 7 Days MC Average Score were 730 (its score had already been climbing all week), the Actual Indicator would be 742 − 730 = 12 points, and the merchant would not alert. A short baseline reacts to recent drift; a longer baseline catches a rise against the merchant's steadier history.

Source: Titan specification (Claude Doc), MVP Parameters tab, P#C2. Copied as written on Oct 14, 2026; updated Oct 19, 2026.

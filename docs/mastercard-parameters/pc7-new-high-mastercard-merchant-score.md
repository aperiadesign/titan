# P#C7 — New High Mastercard Merchant Score

Release: MVP · Aggregations used: A5 (Score Level) · Re-alert rules: Rules · Work item: User Story 152861 · Back to Mastercard Parameters

Parameter Group: Brand

Subgroup: Score Level

## What it Discovers

P#C7 flags merchants whose Mastercard Merchant Score Today is higher than at any point in the Prior 90 Days. A new high means the merchant has reached a risk level it has not shown before, even if the score is still within its usual Score Band. Analysts can see that the merchant is moving into new territory before it becomes a pattern.

## Additional Information

The points above the prior high are displayed in the MC New High | P#C7 column of the Alerted Merchants Grid. Hovering shows Today's MC Highest Score, the Prior 90 Days MC Highest Score and Days Covered.

## Prerequisites

The Mastercard Merchant Score feed is active. At least one prior day of MC Scores; a merchant with no prior day does not alert on P#C7. The look-back uses the days available, up to 90.

## Re-Alert

Yes. The merchant re-alerts later the same Report Date if the Actual Indicator reaches the Actual Indicator at its most recent alert or re-alert plus the re-alert increment. Values from refreshes in between do not count.

## Parameter Configuration

| Input | Type | Required | Example |
|---|---|---|---|
| Parameter Indicator | Point Increase over the prior high (whole number) | Yes | 1 |
| Parameter Threshold | Minimum Today's MC Highest Score | No | 600 |
| Re-alert increment | Point Increase (whole number) | No (leave blank for no re-alert) | 10 |

The look-back is fixed at Prior 90 Days for the MVP; it can become a setting later if clients ask.

## How it Works

P#C7 compares Today's MC Highest Score (A5) with the merchant's MC Highest Score over the Prior 90 Days, which never includes Today. If Today's MC Highest Score exceeds the prior high by at least the Parameter Indicator, the merchant is a candidate to alert. If a Parameter Threshold is set, Today's MC Highest Score must also meet or exceed that score, so new highs at low-risk levels do not alert.

Edge case: the look-back is up to 90 days and uses the days available; the UI shows Days Covered. With no prior day, the Actual Indicator is Null.

Warning: because there is no minimum history, P#C7 alerts more often on young merchants. A merchant with only a few days of MC Scores beats its prior high easily, because its prior high comes from just those few days and hasn't yet captured the merchant's normal ups and downs. Set the Parameter Threshold high enough to keep these alerts meaningful. New merchants that are already in a high-risk band are caught by P#C1, so P#C7 adds the most value for established merchants moving into new territory.

## Formulas

- Actual Indicator: Today's MC Highest Score − Prior 90 Days MC Highest Score (points)
- Actual Threshold: Today's MC Highest Score

## Examples

Parameter Inputs

| Parameter Setting | Parameter Indicator | Parameter Threshold |
|---|---|---|
| None | 1 point | 600 |

Results

| Element | Merchant A | Merchant B |
|---|---|---|
| Today's MC Highest Score | 812 | 650 |
| Prior 90 Days MC Highest Score (90 of 90 Days Covered) | 788 | 701 |
| Actual Indicator | 24 ✅ | −51 ❌ |
| Actual Threshold | 812 ✅ | 650 ✅ |
| Result | Alerts | Does not alert |

- Merchant A: 812 − 788 = 24 points above its prior high. 24 ≥ 1 and 812 ≥ 600, so the merchant alerts.
- Merchant B: Today's MC Highest Score of 650 is 51 points below its prior high of 701. −51 is below 1, so the merchant does not alert.

Source: Titan specification (Claude Doc), MVP Parameters tab, P#C7. Copied as written on Oct 14, 2026; updated Oct 19, 2026.

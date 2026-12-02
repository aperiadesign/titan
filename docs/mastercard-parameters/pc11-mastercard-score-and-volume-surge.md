# P#C11 — Mastercard Score and Volume Surge

Release: MVP · Aggregations used: A4 (Score Level); A23, A23a (Activity) · Re-alert rules: Rules · Work item: User Story 152865 · Back to Mastercard Parameters

Parameter Group: Brand

Subgroup: Score and Activity

## What it Discovers

P#C11 flags merchants whose Net Amount Today is far above their own Average Daily Transaction Amount and whose Mastercard Merchant Score has risen at the same time. A volume spike on its own is often legitimate growth, such as a sale or a busy season, and is a common source of false positives in VW. When Mastercard's score rises with the volume, the extra activity itself looks riskier. That combination points to bust-out, account takeover or transaction laundering, and it is the core of Titan's case for fewer false positives.

## Additional Information

The volume increase and the score increase are displayed in the Vol % / MC Score Δ | P#C11 column of the Alerted Merchants Grid. When volume alone would have alerted but the MC Score did not rise enough, Titan tags the merchant "would have suppressed" for the pilot report (requirement R17, Decisions and Open Items); it does not alert.

## Prerequisites

The Mastercard Merchant Score feed and processor transaction data are active. At least one prior day of MC Scores for the score baseline; a merchant with no prior day does not alert on P#C11.

## Re-Alert

Yes. The merchant re-alerts later the same Report Date if either Actual Indicator reaches its value at the most recent alert or re-alert plus its re-alert increment, and both indicators are still met. Values from refreshes in between do not count.

## Parameter Configuration

| Input | Type | Required | Example |
|---|---|---|---|
| Parameter Setting: Baseline Period | Prior 7, 30, 60 or 90 Days (each means "up to"); applies to A and B | Yes (default: Prior 30 Days) | Prior 30 Days |
| Parameter Indicator A | Volume: Percentage Increase (whole number) | Yes | 150% |
| Parameter Indicator B | MC Score: Point Increase (whole number) | Yes | 30 |
| Parameter Threshold | Minimum Today's Net Amount ($) | No | $10,000.00 |
| Re-alert increment A | Percentage Increase (whole number) | No (leave blank for no re-alert) | 50% |
| Re-alert increment B | Point Increase (whole number) | No (leave blank for no re-alert) | 15 |

## How it Works

P#C11 has two required indicators and an optional threshold.

- Parameter Indicator A, volume (%): P#C11 compares Today's Net Amount (A23) with the merchant's Average Daily Transaction Amount, net, over the chosen Baseline Period (A23a), which divides by Active Days. The difference is expressed as a percentage increase.
- Parameter Indicator B, MC Score (points): P#C11 subtracts the Baseline Period MC Average Score from the Trailing 24 Hours MC Average Score, the same as P#C2.
- Threshold (optional, $): Today's Net Amount must meet or exceed this dollar amount, so small merchants with tiny dollar spikes do not alert.

The merchant alerts only when both Actual Indicators meet or exceed their Parameter Indicators, and the threshold is met if one is set.

Edge cases (volume): if the merchant has no prior history, or its Baseline Period Net Amount was $0.00, the Actual Indicator A is Today's Net Amount × 100, capped at 9,999%. Edge case (score): the score baseline uses the Days Covered, up to the Baseline Period. With no prior day, the Actual Indicator B is Null and P#C11 does not alert; P#C1 and P#C5 still watch these merchants.

## Formulas

- Baseline Period Average Daily Transaction Amount, net (A23a): Baseline Period Net Amount ÷ Active Days
- Actual Indicator A: ((Today's Net Amount − Baseline Period Average Daily Transaction Amount) ÷ Baseline Period Average Daily Transaction Amount) × 100 = percentage increase
- Exception (no prior history or dormant): Actual Indicator A = Today's Net Amount × 100, capped at 9,999%
- Actual Indicator B: Trailing 24 Hours MC Average Score − Baseline Period MC Average Score (points)
- Actual Threshold: Today's Net Amount

## Examples

Parameter Inputs

| Parameter Setting | Parameter Indicator A | Parameter Indicator B | Parameter Threshold |
|---|---|---|---|
| Baseline Period = Prior 30 Days | 150% (volume) | 30 points (MC Score) | $10,000.00 |

Results

| Element | Merchant A | Merchant B |
|---|---|---|
| Prior 30 Days Net Amount | $150,000.00 | $151,875.00 |
| Prior 30 Days Active Days | 25 | 25 |
| Prior 30 Days Average Daily Transaction Amount (net) | $6,000.00 | $6,075.00 |
| Today's Net Amount | $18,000.00 | $19,500.00 |
| Actual Indicator A | 200% ✅ | 221% ✅ |
| Trailing 24 Hours MC Average Score | 731 | 704 |
| Prior 30 Days MC Average Score | 695 | 699 |
| Actual Indicator B | 36 ✅ | 5 ❌ |
| Actual Threshold | $18,000.00 ✅ | $19,500.00 ✅ |
| Result | Alerts | Does not alert (tagged "would have suppressed") |

- Merchant A: volume is up 200%, the MC Average Score is up 36 points, and Today's Net Amount is $18,000.00. 200% ≥ 150%, 36 ≥ 30 and $18,000.00 ≥ $10,000.00, so the merchant alerts.
- Merchant B: volume is up 221% and the threshold is met, but the MC Average Score rose only 5 points. 5 is below 30, so the merchant does not alert. A volume-only parameter would likely have alerted on this merchant; Titan tags it so the pilot report can show whether a loss followed.

Source: Titan specification (Claude Doc), MVP Parameters tab, P#C11. Copied as written on Oct 14, 2026; updated Oct 19, 2026.

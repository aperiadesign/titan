# P#C5 — Largest Single Mastercard Score Jump

Release: MVP · Aggregations used: A11 (Movement); A18 (Volatility) · Re-alert rules: Rules · Work item: User Story 152859 · Back to Mastercard Parameters

Parameter Group: Brand

Subgroup: Score Movement

## What it Discovers

P#C5 flags merchants whose Mastercard Merchant Score jumped sharply on a single transaction. Because the score is built to move slowly, one transaction that moves it up by many points means Mastercard saw that transaction as very different from the merchant's normal activity. P#C5 catches this even when the Trailing 24 Hours MC Average Score barely moves and P#C2 would not alert, and it works for new merchants with no history.

## Additional Information

Today's MC Largest Post-Transaction Score Increase is displayed in the MC Jump | P#C5 column of the Alerted Merchants Grid. Hovering shows the transaction behind it: amount, type and time. DQ Details shows the same detail in the reason statement.

## Prerequisites

The Mastercard Merchant Score feed is active.

## Re-Alert

Yes. The merchant re-alerts later the same Report Date if a new MC Post-Transaction Score Increase reaches the Actual Indicator at its most recent alert or re-alert plus the re-alert increment. Values from refreshes in between do not count.

## Parameter Configuration

| Input | Type | Required | Example |
|---|---|---|---|
| Parameter Indicator | Point Increase (whole number) | Yes | 30 |
| Parameter Threshold | Minimum transaction amount ($) | No | $100.00 |
| Re-alert increment | Point Increase (whole number) | No (leave blank for no re-alert) | 10 |

## How it Works

For every scored transaction Today, Titan has the MC Post-Transaction Score Change (A10). P#C5 takes the largest increase (A11). If that increase meets or exceeds the Parameter Indicator, the merchant is a candidate to alert. If a Parameter Threshold is set, the transaction that caused the increase must also be at or above that dollar amount, which filters out big score moves on tiny transactions.

Edge case: the merchant's first scored transaction has no MC Post-Transaction Score before it, so it produces no change.

## Formulas

- MC Post-Transaction Score Change (A10): MC Post-Transaction Score − the MC Post-Transaction Score just before it
- Actual Indicator: Today's MC Largest Post-Transaction Score Increase (A11), in points
- Actual Threshold: ABS(amount of the transaction behind that increase)

## Examples

Parameter Inputs

| Parameter Setting | Parameter Indicator | Parameter Threshold |
|---|---|---|
| None | 30 points | $100.00 |

Results

| Element | Merchant A | Merchant B |
|---|---|---|
| MC Post-Transaction Score Changes Today | +4 ($38.00 sale), +45 ($2,400.00 sale at 2:14 AM), +2 ($55.00 sale) | +6 ($120.00 sale), +18 ($640.00 sale), +3 ($90.00 sale) |
| Actual Indicator | 45 ✅ | 18 ❌ |
| Actual Threshold | $2,400.00 ✅ | $640.00 ✅ |
| Result | Alerts | Does not alert |

- Merchant A: the MC Post-Transaction Score went from 616 to 661 on one $2,400.00 sale. 45 ≥ 30 and $2,400.00 ≥ $100.00, so the merchant alerts.
- Merchant B: the largest MC Post-Transaction Score Increase is 18 points. 18 is below 30, so the merchant does not alert.

Source: Titan specification (Claude Doc), MVP Parameters tab, P#C5. Copied as written on Oct 14, 2026; updated Oct 19, 2026.

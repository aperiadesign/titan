# P#C1 — Mastercard Merchant Score Band Level

Release: MVP · Aggregations used: A1, A8 (Score Level) · Re-alert rules: Rules · Work item: User Story 152855 · Back to Mastercard Parameters

Parameter Group: Brand

Subgroup: Score Level

## What it Discovers

P#C1 flags merchants whose current Mastercard Merchant Score has reached a risk band you choose, such as High or Critical. Mastercard's score already weighs merchant, card, cardholder, MATCH and historical activity, so a merchant sitting in a high band is a direct signal from the card brand. P#C1 is the simplest Titan parameter and works from a merchant's first scored transaction, which makes it valuable for new merchants with no history.

## Additional Information

The merchant's MC Current Band is displayed in the MC Band | P#C1 column of the Alerted Merchants Grid. Hovering shows the MC Current Cycle Score.

## Prerequisites

The Mastercard Merchant Score feed is active, and the client's Score Bands are configured.

## Re-Alert

Yes, when the user enters a re-alert increment of 1, 2, 3 or 4 bands. The merchant re-alerts later the same Report Date if its band rises by at least the increment above the band at its most recent alert or re-alert (for example, with an increment of 1, High to Critical re-alerts). Bands from refreshes in between do not count. With no increment, P#C1 alerts once per Report Date and then only refreshes.

## Parameter Configuration

| Input | Type | Required | Example |
|---|---|---|---|
| Parameter Indicator | Band (Very Low, Low, Medium, High or Critical) | Yes | High |
| Re-alert increment | Bands: 1, 2, 3 or 4 | No (leave blank for no re-alert) | 1 |

P#C1 has no threshold. Its re-alert increment, if entered, counts whole bands: 1, 2, 3 or 4.

## How it Works

After each Mastercard File Cycle, P#C1 places the merchant's MC Current Cycle Score into the client's Score Bands. If that band is at or above the band set in the Parameter Indicator, the merchant alerts. There is no threshold.

## Formulas

- Actual Indicator: MC Current Band (A8), the Score Band that contains the MC Current Cycle Score
- Alert condition: MC Current Band ≥ Parameter Indicator band
- Actual Threshold: None

## Examples

Parameter Inputs

| Parameter Setting | Parameter Indicator | Parameter Threshold |
|---|---|---|
| None | High (alert on High or Critical) | None |

Results

| Element | Merchant A | Merchant B |
|---|---|---|
| MC Current Cycle Score | 642 | 575 |
| MC Current Band | High | Medium |
| Actual Indicator | High ✅ | Medium ❌ |
| Result | Alerts | Does not alert |

- Merchant A: a score of 642 falls in High (600–799). High ≥ High, so the merchant alerts.
- Merchant B: a score of 575 falls in Medium (400–599). Medium is below High, so the merchant does not alert.
- Re-alert: if Merchant A's MC Current Cycle Score reaches 815 in a later Mastercard File Cycle the same Report Date, its band moves to Critical and it re-alerts.

Source: Titan specification (Claude Doc), MVP Parameters tab, P#C1. Copied as written on Oct 14, 2026; updated Oct 19, 2026.

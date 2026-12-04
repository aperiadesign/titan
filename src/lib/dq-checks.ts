import {
  BAND_LEVEL,
  PARAMETERS,
  PARAM_ORDER,
  VW_PARAMETERS,
  formatCurrency,
  formatSigned,
  mcBand,
  vwActualFor,
  type Alert,
  type McBand,
  type Merchant,
  type ParamCode,
} from "./data"
import { dqAssignmentFor } from "./dq-assignments"

/**
 * DQ Details as the spec's Results tables read: each parameter that alerted, and every check it was tested on (its
 * Parameter Indicator, a second indicator where the logic needs one, and its Parameter Threshold when one is set), each
 * with the configured value, the merchant's actual value, and whether the actual meets it. A merchant alerts only when
 * every check meets.
 */

/** One check of a parameter: a Parameter Indicator or the Parameter Threshold, against the merchant's actual value. */
export interface DqCheck {
  /** "Parameter Indicator", "Parameter Indicator A · Volume", "Parameter Threshold". */
  label: string
  /** The value the queue's assignment sets, with what it measures. */
  configured: string
  configuredNote?: string
  /** The merchant's Actual Indicator or Actual Threshold. */
  actual: string
  meets: boolean
  /** Where the next re-alert is, on the check that re-alerts (the indicator). */
  nextReAlert?: string | null
  /** VisionWeb's re-alert value for this check: its Re-Alert Indicator or Re-Alert Threshold, as VisionWeb sets it. */
  reAlert?: string
}

/** A parameter that alerted, with the setting its comparison uses and its checks. */
export interface DqParameter {
  code: string
  name: string
  /** The Parameter Setting, such as the Baseline Period: "Baseline Period · Prior 30 Days". */
  setting?: string
  /** For a comparison with a prior period: the days the merchant has of it, such as "28 of 30". */
  daysCovered?: string
  checks: DqCheck[]
}

/**
 * Each Mastercard MVP parameter's definition: the first sentence of "What it Discovers" in its doc under
 * docs/mastercard-parameters/, word for word (scripts/mc-definitions.test.mjs checks it). Change the doc first.
 */
export const MC_DEFINITIONS: Record<ParamCode, string> = {
  "P#C1": "P#C1 flags merchants whose current Mastercard Merchant Score has reached a risk band you choose, such as High or Critical.",
  "P#C2": "P#C2 identifies merchants whose Mastercard Merchant Score over the Trailing 24 Hours is significantly higher than their own recent average.",
  "P#C5": "P#C5 flags merchants whose Mastercard Merchant Score jumped sharply on a single transaction.",
  "P#C7": "P#C7 flags merchants whose Mastercard Merchant Score Today is higher than at any point in the Prior 90 Days.",
  "P#C11": "P#C11 flags merchants whose Net Amount Today is far above their own Average Daily Transaction Amount and whose Mastercard Merchant Score has risen at the same time.",
}

/** The number in a configured value: "≥ 40 points" is 40, "≥ $1,000.00" is 1000, "≥ +150% volume" is 150. */
const amountIn = (value: string) => Number(value.replace(/[^0-9.]/g, ""))

/** The days a prior period covers: up to its length, as far back as the merchant was boarded (the spec's partial
 * history, with no minimum). */
const covered = (m: Merchant, days: number) => `${Math.min(days, m.daysSinceBoarding)} of ${days}`

/** The days in a setting's period, such as 30 for "Prior 30 Days". */
const daysIn = (note: string) => Number(note.match(/Prior (\d+) Days/)?.[1] ?? 0)

/** The Mastercard parameters a Mastercard queue alerted on for the merchant, with their checks. */
export function mcDqParameters(merchant: Merchant, alert: Alert): DqParameter[] {
  const assignment = dqAssignmentFor(alert.queueId)
  const m = merchant
  return PARAM_ORDER.filter((code) => alert.violated.includes(code)).map((code) => {
    const set = assignment?.parameters.find((p) => p.code === code)
    const next = m.paramActuals.find((p) => p.code === code)?.nextReAlert ?? null
    const indicator = set?.indicator ?? "—"
    const threshold = set?.threshold
    const days = set ? daysIn(set.settingsNote) : 0
    const base = {
      code,
      name: PARAMETERS[code].name,
      setting: set ? `${set.settings} · ${set.settingsNote}` : undefined,
      daysCovered: days ? covered(m, days) : undefined,
    }
    const thresholdCheck = (actual: number, show: string): DqCheck[] =>
      threshold
        ? [{ label: "Parameter Threshold", configured: threshold.value, configuredNote: threshold.note, actual: show, meets: actual >= amountIn(threshold.value) }]
        : []

    switch (code) {
      case "P#C1": {
        // The band the merchant moved up into, against the lowest band the queue alerts on.
        const band = mcBand(m.mcScore)
        const lowest: McBand = indicator.includes("High") ? "High" : "Critical"
        return {
          ...base,
          checks: [
            { label: "Parameter Indicator", configured: indicator, configuredNote: set?.indicatorNote, actual: `${band} (${m.mcScore})`, meets: BAND_LEVEL[band] >= BAND_LEVEL[lowest], nextReAlert: next },
          ],
        }
      }
      case "P#C2":
        return {
          ...base,
          checks: [
            { label: "Parameter Indicator", configured: indicator, configuredNote: set?.indicatorNote, actual: `${formatSigned(m.scoreDelta)} points`, meets: m.scoreDelta >= amountIn(indicator), nextReAlert: next },
            ...thresholdCheck(m.mcScore24hAvg, String(m.mcScore24hAvg)),
          ],
        }
      case "P#C5":
        return {
          ...base,
          checks: [
            { label: "Parameter Indicator", configured: indicator, configuredNote: set?.indicatorNote, actual: `${formatSigned(m.mcJump)} points`, meets: m.mcJump >= amountIn(indicator), nextReAlert: next },
            // The amount of the transaction behind the jump (demo: the day's largest).
            ...thresholdCheck(m.largestTxn, formatCurrency(m.largestTxn)),
          ],
        }
      case "P#C7":
        return {
          ...base,
          checks: [
            { label: "Parameter Indicator", configured: indicator, configuredNote: set?.indicatorNote, actual: `${formatSigned(m.mcNewHigh)} points`, meets: m.mcNewHigh >= amountIn(indicator), nextReAlert: next },
          ],
        }
      case "P#C11": {
        // Two indicators, both tested: A the volume increase, B the P#C2 point increase.
        const b = amountIn(set?.indicatorNote ?? "")
        return {
          ...base,
          checks: [
            { label: "Parameter Indicator A · Volume", configured: indicator, actual: `${formatSigned(m.volumePct, "%")} volume`, meets: m.volumePct >= amountIn(indicator), nextReAlert: next },
            { label: "Parameter Indicator B · MC Score", configured: `≥ +${b} points`, configuredNote: "MC Score Δ (P#C2)", actual: `${formatSigned(m.scoreDelta)} points`, meets: m.scoreDelta >= b },
            ...thresholdCheck(m.netAmount, formatCurrency(m.netAmount)),
          ],
        }
      }
    }
  })
}

/** The VisionWeb parameters a VisionWeb queue alerted on, with VisionWeb's indicator and threshold for each. */
export function vwDqParameters(alert: Alert): DqParameter[] {
  return (alert.vwViolated ?? []).map((code) => {
    const p = VW_PARAMETERS[code]
    // VisionWeb writes the actual as "indicator · threshold", such as "68% · $3,120".
    const [actualIndicator = "—", actualThreshold] = (vwActualFor(alert.mid, code) ?? "—").split(" · ")
    const checks: DqCheck[] = [
      {
        label: "Parameter Indicator",
        configured: p?.indicator ?? "—",
        actual: actualIndicator,
        meets: amountIn(actualIndicator) >= amountIn(p?.indicator ?? "0"),
        reAlert: p?.reIndicator || undefined,
      },
    ]
    if (p?.threshold)
      checks.push({
        label: "Parameter Threshold",
        configured: p.threshold,
        actual: actualThreshold ?? "—",
        meets: amountIn(actualThreshold ?? "0") >= amountIn(p.threshold),
        reAlert: p.reThreshold || undefined,
      })
    return { code, name: p?.name ?? code, checks }
  })
}

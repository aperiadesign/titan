import {
  EARLIER_TODAY,
  VW_PARAMETERS,
  allAlertsForMerchant,
  merchantAlertHistoryFor,
  minutesOf,
  paramKind,
  timeOfMinutes,
  type Alert,
  type Merchant,
  type ParamCode,
  type WorkState,
  type WorkStatus,
} from "./data"
import { mcDqParameters, vwDqParameters, type DqParameter } from "./dq-checks"

/** One parameter in a detection queue alert, as VisionWeb's DQ Details grid lists it. */
export interface ViolatedParameter {
  code: string
  reAlert: boolean
  /** The configured and actual values of its indicators: one, or two where the logic needs a second (P#C11). */
  indicators: { configured: string; actual: string }[]
  threshold?: { configured: string; actual: string }
  fileType: string
}

/** One detection queue alert on the merchant: when, which detection queue, its work, and every parameter it tripped. */
export interface ViolationRecord {
  key: string
  reportDate: string
  /** "10/28/2026 06:12 PM". */
  alertedOn: string
  queueId: string
  kind: "Alert" | "Re-Alert"
  status: WorkStatus
  dispositions?: string[]
  /** When it was worked, and by whom; for WIP, who holds it. */
  workedOn?: string
  userName?: string
  daysAgo: number
  parameters: ViolatedParameter[]
}

/** A parameter as it read at an earlier alert today: its indicator then, and the re-alert that set (DQ Details too). */
export function asItRead(p: DqParameter, mid: string, queueId: string, when: string): DqParameter {
  const then = EARLIER_TODAY.find((e) => e.mid === mid && e.queueId === queueId && e.code === p.code && when.endsWith(e.time))?.indicator
  if (!then) return p
  return { ...p, checks: p.checks.map((c) => (c.label === "Parameter Indicator" ? { ...c, actual: then.actual, nextReAlert: then.nextReAlert } : c)) }
}

/** Which file a parameter reads: Mastercard's score file for its P#C parameters; VisionWeb's file by its group. */
/**
 * The files a parameter reads, as VisionWeb's DQ Details lists them under File Type: one or several, such as P100's
 * "Merchant Information, Transaction". Demo rule by VisionWeb group: Auth reads Authorization; Duplicates and Contract
 * read the merchant's information with its transactions; the rest, Transaction. Mastercard's read its score file.
 */
export function fileTypesOf(code: string): string[] {
  if (code.startsWith("P#C")) return ["Mastercard Score"]
  const group = VW_PARAMETERS[code]?.group ?? ""
  if (group === "Auth") return ["Authorization"]
  if (group === "Duplicates" || group === "Contract") return ["Merchant Information", "Transaction"]
  return ["Transaction"]
}

/** A parameter code's number, for ordering by parameter ID: P#C2 before P#C11, P4 before P12. */
export const idOf = (code: string) => Number(code.replace(/\D/g, "")) || 0

function violated(p: DqParameter, reAlert: boolean): ViolatedParameter {
  const indicators = p.checks.filter((c) => c.label.startsWith("Parameter Indicator"))
  const threshold = p.checks.find((c) => c.label === "Parameter Threshold")
  return {
    code: p.code,
    reAlert,
    indicators: indicators.map((c) => ({ configured: c.configured, actual: c.actual })),
    threshold: threshold && { configured: threshold.configured, actual: threshold.actual },
    fileType: fileTypesOf(p.code).join(", "),
  }
}

/** Who worked the demo's earlier alerts, by turn. */
const EARLIER_ANALYSTS = ["Marcus Lee", "Jordan Park", "Priya Shah"]

/** "06:12 PM" plus some minutes, the same day. */
const later = (time: string, minutes: number) => timeOfMinutes(Math.min(minutesOf(time) + minutes, 23 * 60 + 59))

/**
 * The merchant's detection queue alerts, newest first: one record per alert, each with every parameter it tripped and
 * that parameter's values, the alert's work and who did it. Today's latest alerts carry their detection queue's current
 * work; earlier ones show how they were worked. Demo data: earlier days reuse the parameters' current values.
 */
export function violationHistoryFor(merchant: Merchant, workFor: (queueId: string) => WorkState): ViolationRecord[] {
  const alerts = allAlertsForMerchant(merchant.mid)
  const alertOf = (queueId: string) => alerts.find((a) => a.queueId === queueId)
  const rows = merchantAlertHistoryFor(merchant, (queueId) => workFor(queueId))
  const groups = new Map<string, typeof rows>()
  for (const r of rows) {
    const key = `${r.dateTime}|${r.queueId}`
    groups.set(key, [...(groups.get(key) ?? []), r])
  }
  let turn = 0
  return [...groups.entries()]
    .map(([key, list]): ViolationRecord | null => {
      const first = list[0]
      const alert = alertOf(first.queueId) as Alert | undefined
      if (!alert) return null
      const params = alert.vwViolated ? vwDqParameters(alert) : mcDqParameters(merchant, alert)
      const codes = [...new Set(list.flatMap((r) => r.params))].sort((x, y) => idOf(x) - idOf(y))
      const time = first.dateTime.slice(11)
      const latest = first.daysAgo === 0 && time === alert.time
      // The latest alert today has the detection queue's current work; an earlier one was worked before the next came.
      const work: WorkState = latest
        ? (alert.vwStatus ?? workFor(alert.queueId))
        : { status: first.status, dispositions: ["Cleared — No Action"], assignee: EARLIER_ANALYSTS[turn++ % EARLIER_ANALYSTS.length], at: later(time, 48) }
      const done = work.status === "worked"
      return {
        key,
        reportDate: first.dateTime.slice(0, 10),
        alertedOn: first.dateTime,
        queueId: first.queueId,
        kind: list.every((r) => r.kind === "Re-Alert") ? "Re-Alert" : "Alert",
        status: work.status,
        dispositions: done ? work.dispositions : undefined,
        workedOn: done && work.at ? `${first.dateTime.slice(0, 10)} ${work.at}` : undefined,
        userName: work.status === "unworked" ? undefined : work.assignee,
        daysAgo: first.daysAgo,
        parameters: codes.flatMap((code) => {
          const p = params.find((x) => x.code === code)
          if (!p) return []
          const reAlert = alert.vwViolated
            ? list.find((r) => r.params.includes(code))?.kind === "Re-Alert"
            : latest
              ? paramKind(alert, code as ParamCode) === "Re-Alert"
              : list.find((r) => r.params.includes(code))?.kind === "Re-Alert"
          return [violated(asItRead(p, merchant.mid, first.queueId, first.dateTime), reAlert)]
        }),
      }
    })
    .filter((r): r is ViolationRecord => !!r && r.parameters.length > 0)
    .sort(
      (a, b) =>
        a.daysAgo - b.daysAgo ||
        b.reportDate.localeCompare(a.reportDate) ||
        minutesOf(b.alertedOn.slice(11)) - minutesOf(a.alertedOn.slice(11))
    )
}

"use client"

import { ALERTS, getMerchant, vwAlertsFor, type Alert } from "./data"
import type { Row } from "./columns"
import { useTitan } from "./store"
import { isOpenCase } from "./cases"

export function useRows(alerts: Alert[] = ALERTS): Row[] {
  const { statuses, cases } = useTitan()
  return alerts.map((alert) => {
    const merchant = getMerchant(alert.mid)!
    // A VisionWeb queue's alert carries VisionWeb's work; a Mastercard alert, the merchant's work here.
    const s = alert.vwStatus ?? statuses[alert.id]
    const openCases = (cases[alert.mid] ?? []).filter(isOpenCase).length
    return { alert, merchant, status: s.status, dispositions: s.dispositions, assignee: s.assignee, openCases }
  })
}

export function summarize(rows: Row[]) {
  const unworked = rows.filter((r) => r.status === "unworked").length
  const wip = rows.filter((r) => r.status === "wip").length
  const worked = rows.filter((r) => r.status === "worked").length
  const total = rows.length
  const netAmount = rows.reduce((s, r) => s + r.merchant.netAmount, 0)
  // Alerted merchants that VisionWeb also alerted on (with VW Parameters), and those it did not: the two systems' overlap.
  const withVw = rows.filter((r) => vwAlertsFor(r.merchant.mid).length > 0).length
  return { total, withVw, withoutVw: total - withVw, unworked, wip, worked, pctWorked: total ? Math.round((worked / total) * 100) : 0, netAmount }
}

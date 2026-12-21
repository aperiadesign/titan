import type { Alert, Merchant, WorkStatus } from "./data"

export type ViewScope = "queue" | "merchant"

export type ColumnId =
  | "workStatus"
  | "disposition"
  | "assignee"
  | "lockedBy"
  | "mid"
  | "merchantName"
  | "queueName"
  | "mcc"
  | "iso"
  | "subIso"
  | "agent"
  | "violated"
  | "vwAlerts"
  | "parameters"
  | "mcScore"
  | "mcBand"
  | "scoreDelta"
  | "newHigh"
  | "jump"
  | "volScore"
  | "netAmount"
  | "history"
  | "alertRealert"
  | "alertTime"
  | "avgNetTicket"
  | "dbaName"
  | "daysSinceBoarding"
  | "feedHealth"
  | "largestTxn"
  | "mcHighToday"
  | "mcScore24hAvg"
  | "txnCount"
  | "openCases"
  | "reasonCode"
  | "partialHistory"

export interface ColumnDef {
  id: ColumnId
  label: string
  /** Header label in the grid, if different from the label. Never a parameter code (owner, 2026-12-18): the code
   *  stays in Edit View's list. */
  header?: string
  /** Source code shown at the right of the Edit View list (A1, P#C1…). */
  code?: string
  /** Locked: always shown and always first, in this order; cannot be hidden or moved (lock icon in Edit View). */
  locked?: boolean
  align?: "left" | "right"
  width: number
  /** The column's least width as a Tailwind class, written out in full so Tailwind finds it. */
  minWidth: string
  scopes?: ViewScope[]
}

export const COLUMNS: ColumnDef[] = [
  // Where the merchant's work stands, how it was worked, and who holds it, as three columns: a queue's grid and Alerted
  // Merchants alike (owner, 2026-12-10). On Alerted Merchants they are the merchant's own work, as its page shows it.
  { id: "workStatus", label: "Work Status", locked: true, width: 150, minWidth: "min-w-[150px]" },
  { id: "mid", label: "MID", locked: true, width: 160, minWidth: "min-w-[160px]" },
  // As wide as its longest name, from 160px (its heading) up to 240px, where a longer name is cut short and shows in
  // full on hover (owner, 2026-12-18: 300px left it far wider than its names, frozen at the left).
  { id: "merchantName", label: "Merchant Name", locked: true, width: 240, minWidth: "min-w-[160px]" },
  { id: "disposition", label: "Disposition", width: 190, minWidth: "min-w-[190px]" },
  { id: "assignee", label: "Last Updated by", width: 160, minWidth: "min-w-[160px]" },
  // Who holds the merchant in WIP (owner, 2026-12-18): shown from Edit View, hidden by default, as the Work Status
  // badge's tooltip already names the holder. Its filter narrows to one person's work, such as your own. A lock is
  // Titan's, so a VisionWeb queue's grid does not hold it.
  { id: "lockedBy", label: "Locked by", width: 160, minWidth: "min-w-[160px]" },
  // How many queues alerted on the merchant; the count opens a card that lists them. Left-aligned like every count button
  // (Parameters, Disposition): a button is not a figure to compare digit by digit (owner, 2026-12-10).
  { id: "queueName", label: "Detection Queues", width: 190, minWidth: "min-w-[190px]", scopes: ["merchant"] },
  // The code and its English description, as Merchant Information shows it (owner, 2026-12-10).
  { id: "mcc", label: "MCC", width: 300, minWidth: "min-w-[300px]" },
  // The merchant's hierarchy (the doc's change requests: narrow the list by hierarchy). Off at first, as the grid is
  // wide; their filters are always there, first in the Filter's Column list (owner, 2026-12-21).
  { id: "iso", label: "ISO", width: 140, minWidth: "min-w-[140px]" },
  { id: "subIso", label: "Sub-ISO", width: 150, minWidth: "min-w-[150px]" },
  { id: "agent", label: "Agent", width: 150, minWidth: "min-w-[150px]" },
  { id: "violated", label: "MC Parameters", width: 190, minWidth: "min-w-[190px]", scopes: ["queue"] },
  { id: "vwAlerts", label: "VW Parameters", width: 190, minWidth: "min-w-[190px]", scopes: ["queue"] },
  // How many parameters alerted on the merchant, a count per system beside its mark; the count opens the list.
  { id: "parameters", label: "Parameters", width: 150, minWidth: "min-w-[150px]", scopes: ["merchant"] },
  { id: "mcScore", label: "MC Score", code: "A1", align: "right", width: 120, minWidth: "min-w-[120px]" },
  // The reason code that came with the latest score, beside it: its pattern, then the code. A fact of the merchant's, the
  // same in every queue, so both grids show it (owner, 2026-12-11).
  { id: "reasonCode", label: "MC Reason Code", width: 380, minWidth: "min-w-[380px]" },
  // A Mastercard parameter's Actual Indicator, headed with its code. MC Band and MC Jump are facts of the merchant, so
  // Alerted Merchants shows them too. MC Score Δ, MC New High and Net Amount Δ % compare against periods each queue's
  // DQ Assignment sets (Prior 30 Days, Prior 90 Days), so they are a queue's grid only (owner, 2026-12-11).
  { id: "mcBand", label: "MC Band", code: "P#C1", width: 160, minWidth: "min-w-[160px]" },
  { id: "scoreDelta", label: "MC Score Δ", code: "P#C2", align: "right", width: 180, minWidth: "min-w-[180px]", scopes: ["queue"] },
  { id: "newHigh", label: "MC New High", code: "P#C7", align: "right", width: 180, minWidth: "min-w-[180px]", scopes: ["queue"] },
  { id: "jump", label: "MC Jump", code: "P#C5", align: "right", width: 160, minWidth: "min-w-[160px]" },
  // P#C11's volume half only, as a whole-number %: its score half is the P#C2 column (owner, 2026-12-10).
  { id: "volScore", label: "Net Amount Δ %", code: "P#C11", align: "right", width: 200, minWidth: "min-w-[200px]", scopes: ["queue"] },
  // Whether any of the queue's prior periods reaches back further than the merchant was boarded, so the measures beside
  // it rest on fewer days than the queue sets: a queue's grid only, as the periods are the queue's (owner, 2026-12-11).
  { id: "partialHistory", label: "Partial History", width: 150, minWidth: "min-w-[150px]", scopes: ["queue"] },
  { id: "netAmount", label: "Net Amount", code: "A23", align: "right", width: 160, minWidth: "min-w-[160px]" },
  // How many times the merchant alerted in 90 days: alerts, not parameter violations (owner, 2026-12-10).
  { id: "history", label: "Alerts 90 Days", align: "right", width: 140, minWidth: "min-w-[140px]" },
  // How many of the merchant's cases are still being worked (Open, On Hold, Reopened): someone is already looking into it.
  { id: "openCases", label: "Open Cases", align: "right", width: 130, minWidth: "min-w-[130px]" },
  { id: "alertRealert", label: "Alert/Re-Alert", width: 150, minWidth: "min-w-[150px]" },
  { id: "alertTime", label: "Last Alert Date", width: 200, minWidth: "min-w-[200px]" },
  { id: "avgNetTicket", label: "Avg Net Ticket", code: "A24", align: "right", width: 140, minWidth: "min-w-[140px]" },
  { id: "dbaName", label: "DBA Name", width: 180, minWidth: "min-w-[180px]" },
  { id: "daysSinceBoarding", label: "Days Since Boarding", align: "right", width: 170, minWidth: "min-w-[170px]" },
  { id: "feedHealth", label: "Feed Health", code: "A31", width: 120, minWidth: "min-w-[120px]" },
  { id: "largestTxn", label: "Largest Txn", code: "A25", align: "right", width: 130, minWidth: "min-w-[130px]" },
  { id: "mcHighToday", label: "MC High Today", code: "A5", align: "right", width: 140, minWidth: "min-w-[140px]" },
  { id: "mcScore24hAvg", label: "MC Score 24H Avg", code: "A4", align: "right", width: 160, minWidth: "min-w-[160px]" },
  { id: "txnCount", label: "Txn Count", code: "A22", align: "right", width: 110, minWidth: "min-w-[110px]" },
]

export const columnById = (id: ColumnId) => COLUMNS.find((c) => c.id === id)!

export const columnsForScope = (scope: ViewScope) =>
  COLUMNS.filter((c) => !c.scopes || c.scopes.includes(scope))

export const lockedColumns = (scope: ViewScope) => columnsForScope(scope).filter((c) => c.locked)
export const optionalColumns = (scope: ViewScope) => columnsForScope(scope).filter((c) => !c.locked)

export const DEFAULT_VISIBLE: ColumnId[] = [
  "disposition",
  "assignee",
  "mcc",
  "queueName",
  "parameters",
  "violated",
  "vwAlerts",
  "mcScore",
  "reasonCode",
  "mcBand",
  "scoreDelta",
  "newHigh",
  "jump",
  "volScore",
  "partialHistory",
  "netAmount",
  "history",
  "openCases",
  "alertRealert",
  "alertTime",
]

/** Order and visibility of the scope's optional columns; locked columns are not stored in a view. */
export interface ColumnSetting {
  id: ColumnId
  visible: boolean
}

export function defaultColumnSettings(scope: ViewScope, visible: ColumnId[] = DEFAULT_VISIBLE): ColumnSetting[] {
  const optional = optionalColumns(scope).map((c) => c.id)
  const ordered = [...visible.filter((id) => optional.includes(id)), ...optional.filter((id) => !visible.includes(id))]
  return ordered.map((id) => ({ id, visible: visible.includes(id) }))
}

export interface SavedView {
  id: string
  name: string
  columns: ColumnSetting[]
}

export interface Row {
  /** The row's alert: its queue's alert, or in a one-row-per-merchant grid the merchant's latest alert. */
  alert: Alert
  merchant: Merchant
  status: WorkStatus
  /** Once Worked: how, one or more, such as "Contact Merchant" and "Hold Funds". */
  dispositions?: string[]
  /** Who holds the merchant in WIP, or worked it. */
  assignee?: string
  /** How many of the merchant's cases are still being worked. */
  openCases: number
  /** In a one-row-per-merchant grid: every alert of the merchant, latest first. */
  alerts?: Alert[]
}

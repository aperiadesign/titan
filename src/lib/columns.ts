import type { Alert, Merchant, WorkStatus } from "./data"

export type ViewScope = "queue" | "merchant"

export type ColumnId =
  | "workStatus"
  | "disposition"
  | "assignee"
  | "mid"
  | "merchantName"
  | "queueName"
  | "mcc"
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

export interface ColumnDef {
  id: ColumnId
  label: string
  /** Header label in the grid, if different (e.g. "MC Band · P#C1"). */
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
  // A queue's merchant: where its work stands, how it was worked, and who holds it, as three columns.
  { id: "workStatus", label: "Work Status", locked: true, width: 150, minWidth: "min-w-[150px]", scopes: ["queue"] },
  { id: "mid", label: "MID", locked: true, width: 160, minWidth: "min-w-[160px]" },
  { id: "merchantName", label: "Merchant Name", locked: true, width: 300, minWidth: "min-w-[300px]" },
  { id: "disposition", label: "Disposition", width: 190, minWidth: "min-w-[190px]", scopes: ["queue"] },
  { id: "assignee", label: "Last Updated By", width: 160, minWidth: "min-w-[160px]", scopes: ["queue"] },
  // How many queues alerted on the merchant; the count opens a card that lists them.
  { id: "queueName", label: "Queues", align: "right", width: 100, minWidth: "min-w-[100px]", scopes: ["merchant"] },
  { id: "mcc", label: "MCC", width: 90, minWidth: "min-w-[90px]" },
  { id: "violated", label: "MC Parameters", width: 190, minWidth: "min-w-[190px]", scopes: ["queue"] },
  { id: "vwAlerts", label: "VW Parameters", width: 190, minWidth: "min-w-[190px]", scopes: ["queue"] },
  // How many parameters alerted on the merchant, a count per system beside its mark; the count opens the list.
  { id: "parameters", label: "Parameters", width: 150, minWidth: "min-w-[150px]", scopes: ["merchant"] },
  { id: "mcScore", label: "MC Score", code: "A1", align: "right", width: 120, minWidth: "min-w-[120px]" },
  // A Mastercard parameter's Actual Indicator, on a Mastercard queue only. On Alerted Merchants the value sits beside its code in
  // Parameters, and filters still reach it.
  { id: "mcBand", label: "MC Band", header: "MC Band · P#C1", code: "P#C1", width: 160, minWidth: "min-w-[160px]", scopes: ["queue"] },
  { id: "scoreDelta", label: "MC Score Δ", header: "MC Score Δ · P#C2", code: "P#C2", align: "right", width: 180, minWidth: "min-w-[180px]", scopes: ["queue"] },
  { id: "newHigh", label: "MC New High", header: "MC New High · P#C7", code: "P#C7", align: "right", width: 180, minWidth: "min-w-[180px]", scopes: ["queue"] },
  { id: "jump", label: "MC Jump", header: "MC Jump · P#C5", code: "P#C5", align: "right", width: 160, minWidth: "min-w-[160px]", scopes: ["queue"] },
  { id: "volScore", label: "Vol %/MC Score Δ", header: "Vol % / Score Δ · P#C11", code: "P#C11", align: "right", width: 200, minWidth: "min-w-[200px]", scopes: ["queue"] },
  { id: "netAmount", label: "Net Amount", code: "A23", align: "right", width: 160, minWidth: "min-w-[160px]" },
  { id: "history", label: "History", align: "right", width: 140, minWidth: "min-w-[140px]" },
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
  "mcBand",
  "scoreDelta",
  "newHigh",
  "jump",
  "volScore",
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

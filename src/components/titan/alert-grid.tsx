"use client"

import * as React from "react"
import Link from "next/link"

import { HoverCard, HoverCardContent, HoverCardTrigger } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { DataTable, RecordLink, type ColumnDef as TableColumn, type DataTableFeatures } from "aperia-ds5/data-table"
import type { FilterField } from "aperia-ds5/list"
import { cn } from "@/lib/utils"
import {
  PARAM_ORDER,
  REPORT_DATE,
  alertKind,
  alertsForMerchant,
  getQueue,
  mcBand,
  minutesOf,
  VW_PARAMETERS,
  vwAlertsFor,
  type McBand,
  type WorkStatus,
} from "@/lib/data"
import { columnById, columnsForScope, lockedColumns, type ColumnDef, type ColumnId, type Row, type ViewScope } from "@/lib/columns"
import { useTitan } from "@/lib/store"
import { CountBadge, McBandBadge, STATUS_LABEL } from "./badges"
import { DispositionControl } from "./disposition-control"
import { DqDetailsLink, QueueLink } from "./links"
import { McLogo } from "./mc-logo"
import { Amount, Signed } from "./numbers"

export type StatusTab = "all" | WorkStatus

/** A row's violated parameters: its queue's, or every queue's merged in parameter order when the row is the merchant. */
const violatedOf = (row: Row) =>
  row.alerts ? PARAM_ORDER.filter((code) => row.alerts!.some((a) => a.violated.includes(code))) : row.alert.violated

/** One row per merchant, carrying its latest alert and all its alerts, latest first. */
function byMerchant(rows: Row[]): Row[] {
  const groups = new Map<string, Row[]>()
  for (const r of rows) groups.set(r.merchant.mid, [...(groups.get(r.merchant.mid) ?? []), r])
  return [...groups.values()].map((g) => {
    const sorted = [...g].sort((x, y) => minutesOf(y.alert.time) - minutesOf(x.alert.time))
    return { ...sorted[0], alerts: sorted.map((r) => r.alert) }
  })
}

function sortValue(row: Row, id: ColumnId): string | number {
  const { merchant: m, alert: a } = row
  switch (id) {
    case "disposition":
      return ["unworked", "wip", "worked"].indexOf(row.status)
    case "mid":
      return m.mid
    case "merchantName":
      return m.name
    case "queueName":
      return getQueue(a.queueId)?.name ?? ""
    case "mcc":
      return m.mcc
    case "violated":
      return violatedOf(row).join(",")
    case "vwAlerts":
      return vwAlertsFor(m.mid).join(",")
    case "mcScore":
    case "mcBand":
      return m.mcScore
    case "scoreDelta":
      return m.scoreDelta
    case "newHigh":
      return m.mcNewHigh
    case "jump":
      return m.mcJump
    case "volScore":
      return m.volumePct
    case "netAmount":
      return m.netAmount
    case "history":
      return m.history90d
    case "alertRealert":
      return alertKind(a)
    case "alertTime":
      return a.time
    case "avgNetTicket":
      return m.avgNetTicket
    case "dbaName":
      return m.dba
    case "daysSinceBoarding":
      return m.daysSinceBoarding
    case "feedHealth":
      return m.feedHealth
    case "largestTxn":
      return m.largestTxn
    case "mcHighToday":
      return m.mcHighToday
    case "mcScore24hAvg":
      return m.mcScore24hAvg
    case "txnCount":
      return m.txnCount
  }
}

/** "+2" after a merchant's queue: a hover card lists every queue the merchant is alerted in, each with its violated
 * parameters and its DQ Details. */
function OtherQueues({ row }: { row: Row }) {
  const all = alertsForMerchant(row.merchant.mid)
  const others = all.length - 1
  if (others <= 0) return null
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <RecordLink aria-label={`${others} more queues`}>+{others}</RecordLink>
      </HoverCardTrigger>
      <HoverCardContent align="start" className="w-[380px]">
        <div className="text-sm font-medium">
          {row.merchant.name} · {all.length} Queues
        </div>
        <ul className="mt-2 flex flex-col">
          {all.map((a, i) => (
            <li key={a.id} className={cn("py-2", i > 0 && "border-t")}>
              <QueueLink queueId={a.queueId} className="text-sm" />
              <div className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
                <span>{a.violated.join(", ")}</span>
                <DqDetailsLink mid={row.merchant.mid} merchantName={row.merchant.name} queueId={a.queueId} />
              </div>
            </li>
          ))}
        </ul>
      </HoverCardContent>
    </HoverCard>
  )
}

function Cell({ row, col }: { row: Row; col: ColumnDef }) {
  const { merchant: m, alert: a } = row
  switch (col.id) {
    case "disposition":
      return <DispositionControl alertId={a.id} note={row.statusNote} />
    case "mid":
      return <span className="tabular-nums">{m.mid}</span>
    case "merchantName":
      return (
        <RecordLink asChild>
          <Link href={`/merchants/${m.mid}`}>{m.name}</Link>
        </RecordLink>
      )
    case "queueName":
      return (
        <div className="flex items-center gap-2">
          <QueueLink queueId={a.queueId} />
          <OtherQueues row={row} />
        </div>
      )
    case "mcc":
      return m.mcc
    case "violated":
      // A merchant in several queues: its parameters merged, and DQ Details per queue in the Queue column's "+N".
      if (row.alerts && row.alerts.length > 1) return <span className="truncate">{violatedOf(row).join(", ")}</span>
      return (
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate">{a.violated.join(", ")}</span>
          <DqDetailsLink mid={m.mid} merchantName={m.name} queueId={a.queueId} />
        </div>
      )
    case "vwAlerts": {
      // VisionWeb's own alerts on the merchant, beside Titan's MC Signals: each P-code names its parameter on hover.
      const vw = vwAlertsFor(m.mid)
      if (!vw.length) return <span className="text-muted-foreground">—</span>
      return (
        <span className="inline-flex flex-wrap gap-x-1">
          {vw.map((code, i) => (
            <Tooltip key={code}>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  {code}
                  {i < vw.length - 1 && ","}
                </span>
              </TooltipTrigger>
              <TooltipContent>{VW_PARAMETERS[code]?.name}</TooltipContent>
            </Tooltip>
          ))}
        </span>
      )
    }
    case "mcScore":
      // The Mastercard mark says whose score it is.
      return (
        <span className="inline-flex items-center gap-1.5">
          <McLogo />
          <span className="tabular-nums">{m.mcScore}</span>
        </span>
      )
    case "mcBand":
      return <McBandBadge score={m.mcScore} />
    case "scoreDelta":
      return <Signed value={m.scoreDelta} />
    case "newHigh":
      return <Signed value={m.mcNewHigh} />
    case "jump":
      return <Signed value={m.mcJump} />
    case "volScore":
      return (
        <>
          <Signed value={m.volumePct} suffix="%" /> / <Signed value={m.scoreDelta} />
        </>
      )
    case "netAmount":
      return <Amount value={m.netAmount} />
    case "history":
      return `${m.history90d} in 90d`
    case "alertRealert":
      return alertKind(a)
    case "alertTime":
      return `${REPORT_DATE} ${a.time}`
    case "avgNetTicket":
      return <Amount value={m.avgNetTicket} />
    case "dbaName":
      return m.dba
    case "daysSinceBoarding":
      return m.daysSinceBoarding.toLocaleString()
    case "feedHealth":
      return m.feedHealth
    case "largestTxn":
      return <Amount value={m.largestTxn} />
    case "mcHighToday":
      return m.mcHighToday
    case "mcScore24hAvg":
      return m.mcScore24hAvg
    case "txnCount":
      return m.txnCount
  }
}

const BANDS: McBand[] = ["Critical", "High", "Medium", "Low", "Very Low"]

const NUMERIC: ColumnId[] = [
  "mcScore", "scoreDelta", "newHigh", "jump", "volScore", "netAmount", "history", "avgNetTicket",
  "daysSinceBoarding", "largestTxn", "mcHighToday", "mcScore24hAvg", "txnCount",
]
const MONEY: ColumnId[] = ["netAmount", "avgNetTicket", "largestTxn"]
// Numbers start at the largest, the order users read them in.
const DESC: ColumnId[] = [...NUMERIC, "alertTime"]

const choices = (values: string[]) => values.map((v) => ({ value: v, text: v }))

/** One filter field per column the grid can show in this scope (visible or hidden in the current view). */
function filterFields(scope: ViewScope): FilterField<Row>[] {
  return columnsForScope(scope).map((c): FilterField<Row> => {
    const label = c.label
    switch (c.id) {
      case "disposition":
        return { id: c.id, label, type: "enum", options: choices(["Unworked", "WIP", "Worked"]), read: (r) => STATUS_LABEL[r.status] }
      case "mcBand":
        return { id: c.id, label, type: "enum", options: choices(BANDS), read: (r) => mcBand(r.merchant.mcScore) }
      case "queueName":
        // Typed text: new detection queues keep arriving, so the filter is not a fixed list.
        return { id: c.id, label, type: "text", read: (r) => (r.alerts ?? [r.alert]).map((a) => getQueue(a.queueId)?.name ?? "").join(" · ") }
      case "violated":
        return { id: c.id, label, type: "enum", options: choices(PARAM_ORDER), read: (r) => violatedOf(r) }
      case "alertRealert":
        return { id: c.id, label, type: "enum", options: choices(["Alert", "Re-Alert"]), read: (r) => alertKind(r.alert) }
      case "vwAlerts":
        return { id: c.id, label, type: "enum", options: Object.keys(VW_PARAMETERS).map((v) => ({ value: v, text: `${v} · ${VW_PARAMETERS[v].name}` })), read: (r) => vwAlertsFor(r.merchant.mid) }
      default:
        if (MONEY.includes(c.id)) return { id: c.id, label, type: "money", read: (r) => Number(sortValue(r, c.id)) }
        if (NUMERIC.includes(c.id)) return { id: c.id, label, type: "number", read: (r) => Number(sortValue(r, c.id)) }
        return { id: c.id, label, type: "text", read: (r) => String(sortValue(r, c.id)) }
    }
  })
}

/** A Titan column as a DataTable column: its value sorts and searches, its cell renders as before. */
function tableColumn(col: ColumnDef): TableColumn<DataTableFeatures, Row> {
  return {
    id: col.id,
    accessorFn: (row) => sortValue(row, col.id),
    header: col.header ?? col.label,
    sortDescFirst: DESC.includes(col.id),
    // Each column keeps the width Titan set for it, so values have room to breathe.
    meta: { align: col.align === "right" ? "right" : undefined, cellClassName: col.minWidth },
    cell: ({ row }) => <Cell row={row.original} col={col} />,
  }
}

const TABS: [StatusTab, string][] = [
  ["all", "All"],
  ["unworked", "Unworked"],
  ["wip", "WIP"],
  ["worked", "Worked"],
]

export function AlertGrid({
  rows,
  scope,
  initialTab = "all",
}: {
  rows: Row[]
  scope: ViewScope
  /** The status tab the grid opens on, such as the one a Queues count links to. */
  initialTab?: StatusTab
}) {
  const { viewState } = useTitan()
  const state = viewState[scope]
  const view = state.views.find((v) => v.id === state.activeId) ?? state.views[0]

  // Work status is per queue, so only queue grids show it: the status tabs and the Disposition column.
  const queueLevel = scope === "queue"
  const [tab, setTab] = React.useState<StatusTab>(initialTab)
  const fields = React.useMemo(() => filterFields(scope), [scope])

  // Same order as Edit View: the locked columns first, then the view's visible columns in its order.
  const viewColumns = view?.columns
  const columns = React.useMemo(() => {
    const chosen = viewColumns?.filter((c) => c.visible).map((c) => columnById(c.id)) ?? []
    return [...lockedColumns(scope), ...chosen].map(tableColumn)
  }, [scope, viewColumns])

  const counts = {
    all: rows.length,
    unworked: rows.filter((r) => r.status === "unworked").length,
    wip: rows.filter((r) => r.status === "wip").length,
    worked: rows.filter((r) => r.status === "worked").length,
  }
  // The unified grid (every queue) has one row per merchant; a queue's grid has one row per merchant in that queue.
  const base = React.useMemo(() => (queueLevel ? rows : byMerchant(rows)), [queueLevel, rows])
  const data = tab === "all" ? base : base.filter((r) => r.status === tab)

  return (
    <DataTable
      columns={columns}
      data={data}
      noun={["alerted merchant", "alerted merchants"]}
      search={{ placeholder: "Search MID or merchant name" }}
      filters={{ fields }}
    >
      {queueLevel && (
        <Tabs value={tab} onValueChange={(v) => setTab(v as StatusTab)}>
          <TabsList>
            {TABS.map(([value, label]) => (
              <TabsTrigger key={value} value={value} className="gap-1.5 px-2">
                {label}
                <CountBadge count={counts[value]} active={tab === value} />
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
    </DataTable>
  )
}

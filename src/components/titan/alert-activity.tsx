"use client"

import * as React from "react"
import { Inbox } from "lucide-react"

import { Badge, CardContent } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import type { FilterField } from "aperia-ds5/list"
import {
  DataTableContent,
  DataTablePagination,
  DataTableToolbar,
  dataTableSortFields,
  isDataTableEmpty,
  useDataTable,
  type ColumnDef,
  type DataTableFeatures,
  type RowData,
} from "aperia-ds5/data-table"
import {
  DISPOSITIONS,
  REPORT_DATE,
  WORK_ORDER,
  alertsForMerchant,
  allAlertsForMerchant,
  getQueue,
  merchantAlertHistoryFor,
  merchantCyclesFor,
  minutesOf,
  type Merchant,
  type WorkStatus,
} from "@/lib/data"
import { useTitan } from "@/lib/store"
import { cn } from "@/lib/utils"
import { STATUS_BADGE, STATUS_LABEL, StatusIcon } from "./badges"
import { DqDetailsLink, OpenInVisionWeb, QueueLink, actionsColumn } from "./links"
import { WorkStatusBadge } from "./work-actions"
import { Dispositions } from "./alert-grid"
import { PersonName } from "./person"
import { ParameterCode, nameOf } from "./parameter-help"

/** An empty table's place in a card: an icon and "No [Items]". */
export function NoRows({ title }: { title: string }) {
  return (
    <CardContent>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </CardContent>
  )
}

const queueName = (id: string) => getQueue(id)?.name ?? ""
const choices = (list: readonly string[]) => list.map((v) => ({ value: v, text: v }))
const STATUS_CHOICES = WORK_ORDER.map((s) => ({ value: STATUS_LABEL[s], text: STATUS_LABEL[s] }))
const statusRank = (s: WorkStatus) => WORK_ORDER.indexOf(s)

/** "10/28/2026 05:48 PM" as a Date, so a date sorts and filters by the moment, not the text. */
const toDate = (text: string) => {
  const [date, hm = "12:00", ap = "AM"] = text.split(" ")
  const [mo, d, y] = date.split("/").map(Number)
  const [h, m] = hm.split(":").map(Number)
  return new Date(y, mo - 1, d, (h % 12) + (ap === "PM" ? 12 : 0), m)
}

/**
 * One of the Alerts card's grids, as Transaction History is built: the list toolbar (search, Filter and Sort), the table
 * with sorting headings (their ⇅ shows on hover, since Sort is there too), and its pager (Data Table in a titled card:
 * DataTableToolbar, then DataTableContent with card={false} and DataTablePagination).
 */
function AlertsGrid<Row extends RowData>({
  rows,
  columns,
  filters,
  search,
  empty,
}: {
  rows: Row[]
  columns: ColumnDef<DataTableFeatures, Row>[]
  filters: FilterField<Row>[]
  search: string
  empty: string
}) {
  const table = useDataTable({ columns, data: rows })
  const sortFields = dataTableSortFields(table)
  if (rows.length === 0) return <NoRows title={empty} />
  return (
    <div className="flex flex-col">
      {!isDataTableEmpty(table) && (
        <DataTableToolbar table={table} search={{ placeholder: search }} filters={{ fields: filters }} sort={sortFields} className="px-4 pt-4 pb-4" />
      )}
      <DataTableContent table={table} sort={sortFields} card={false} empty={{ title: empty }} footer={<DataTablePagination table={table} />} />
    </div>
  )
}

type MerchantAlert = ReturnType<typeof allAlertsForMerchant>[number]

/**
 * The merchant's alert in each detection queue, Mastercard's and VisionWeb's, with its work and what it violated. A
 * VisionWeb queue's alert is worked in VisionWeb: its status shows, and its row opens it there.
 */
export function AlertStatusGrid({ merchant }: { merchant: Merchant }) {
  const { statuses } = useTitan()
  const all = React.useMemo(() => allAlertsForMerchant(merchant.mid), [merchant.mid])
  // Each alert's work, read only: a Mastercard alert's is the merchant's work here, a VisionWeb alert's is VisionWeb's.
  const workOf = React.useCallback((a: MerchantAlert) => a.vwStatus ?? statuses[a.id], [statuses])
  const hasActions = all.some((a) => a.vwViolated)
  // Short values hug their content (w-px, cells never wrap); Queue and Parameters take the width left over.
  const columns = React.useMemo<ColumnDef<DataTableFeatures, MerchantAlert>[]>(
    () => [
      {
        id: "status",
        accessorFn: (a) => STATUS_LABEL[workOf(a).status],
        sortFn: (x, y) => statusRank(workOf(x.original).status) - statusRank(workOf(y.original).status),
        header: "Work Status",
        meta: { cellClassName: "w-px" },
        cell: ({ row }) => <WorkStatusBadge work={workOf(row.original)} />,
      },
      {
        id: "queue",
        accessorFn: (a) => queueName(a.queueId),
        header: "Queue",
        meta: { cellClassName: "min-w-[220px]" },
        cell: ({ row }) => <QueueLink queueId={row.original.queueId} />,
      },
      {
        id: "violated",
        accessorFn: (a) => (a.vwViolated ?? a.violated).join(", "),
        header: "Parameters",
        meta: { cellClassName: "min-w-[160px]" },
        // The queue's parameters open its DQ Details: VisionWeb's read only, Mastercard's with Next Re-Alert.
        cell: ({ row }) => (
          <DqDetailsLink mid={merchant.mid} merchantName={merchant.name} queueId={row.original.queueId} codes={row.original.vwViolated ?? row.original.violated} />
        ),
      },
      {
        id: "alerted",
        accessorFn: (a) => `${REPORT_DATE} ${a.time}`,
        sortFn: (x, y) => minutesOf(x.original.time) - minutesOf(y.original.time),
        header: "Last Alerted",
        meta: { cellClassName: "w-px" },
      },
      { id: "report", accessorFn: () => REPORT_DATE, header: "Report Date", meta: { cellClassName: "w-px" } },
      {
        id: "disposition",
        accessorFn: (a) => workOf(a).dispositions?.join(", ") ?? "",
        header: "Disposition",
        meta: { cellClassName: "w-px" },
        cell: ({ row }) => <Dispositions list={workOf(row.original).dispositions} label={queueName(row.original.queueId) || merchant.name} />,
      },
      {
        id: "assignee",
        accessorFn: (a) => workOf(a).assignee ?? "",
        header: "Last Updated By",
        meta: { cellClassName: "w-px" },
        cell: ({ row }) => <PersonName name={workOf(row.original).assignee} />,
      },
      ...(hasActions ? [actionsColumn<MerchantAlert>((a) => (a.vwViolated ? <OpenInVisionWeb queueId={a.queueId} /> : null))] : []),
    ],
    [workOf, merchant, hasActions]
  )
  const filters = React.useMemo<FilterField<MerchantAlert>[]>(
    () => [
      { id: "status", label: "Work Status", type: "enum", options: STATUS_CHOICES, read: (a) => STATUS_LABEL[workOf(a).status] },
      // Typed, never a list: more queues come.
      { id: "queue", label: "Queue", type: "text", read: (a) => queueName(a.queueId) },
      { id: "violated", label: "Parameters", type: "text", read: (a) => (a.vwViolated ?? a.violated).join(", ") },
      { id: "disposition", label: "Disposition", type: "enum", options: choices(DISPOSITIONS), read: (a) => workOf(a).dispositions ?? [] },
      { id: "assignee", label: "Last Updated By", type: "text", read: (a) => workOf(a).assignee ?? "" },
    ],
    [workOf]
  )
  return <AlertsGrid rows={all} columns={columns} filters={filters} search="Search queues or parameters" empty="No Alerts" />
}

type ViolatedParameter = { code: string; name: string; first: string; latest: string }

/** A date and time's moment, to compare two of them. */
const at = (text: string) => toDate(text).getTime()

/**
 * The parameters the merchant violated today, Mastercard's and VisionWeb's, one row each, read only: when each first
 * alerted (Alert Date) and when it last did (History Date), from its whole history. No queue, work status or
 * disposition: work belongs to the merchant, not to a parameter.
 */
export function ViolatedParameters({ merchant }: { merchant: Merchant }) {
  const rows = React.useMemo(() => {
    const today = new Set(allAlertsForMerchant(merchant.mid).flatMap((a) => a.vwViolated ?? a.violated))
    const byCode = new Map<string, ViolatedParameter>()
    // Only the dates are read, so any status will do.
    for (const r of merchantAlertHistoryFor(merchant, () => "unworked"))
      for (const code of r.params) {
        if (!today.has(code)) continue
        const seen = byCode.get(code)
        if (!seen) byCode.set(code, { code, name: nameOf(code) ?? "", first: r.dateTime, latest: r.dateTime })
        else {
          if (at(r.dateTime) < at(seen.first)) seen.first = r.dateTime
          if (at(r.dateTime) > at(seen.latest)) seen.latest = r.dateTime
        }
      }
    return [...byCode.values()]
  }, [merchant])
  // The parameter, whose name runs long, takes half the width; each date, one fixed length ("10/28/2026 06:12 PM"), a
  // quarter. Hugging the dates pushed them to the far right (owner, 2026-12-07; scripts/parameter-name.test.mjs).
  const columns = React.useMemo<ColumnDef<DataTableFeatures, ViolatedParameter>[]>(
    () => [
      {
        id: "parameter",
        accessorFn: (p) => `${p.code} ${p.name}`,
        header: "Parameter",
        meta: { cellClassName: "w-1/2" },
        // Its code and name, as the requirement asks, with the help mark for its definition.
        cell: ({ row: { original: p } }) => <ParameterCode code={p.code} named />,
      },
      {
        id: "first",
        accessorFn: (p) => p.first,
        sortFn: (x, y) => at(x.original.first) - at(y.original.first),
        header: "Alert Date",
        meta: { cellClassName: "w-1/4 whitespace-nowrap tabular-nums" },
      },
      {
        id: "latest",
        accessorFn: (p) => p.latest,
        sortFn: (x, y) => at(x.original.latest) - at(y.original.latest),
        header: "History Date",
        meta: { cellClassName: "w-1/4 whitespace-nowrap tabular-nums" },
      },
    ],
    []
  )
  const filters = React.useMemo<FilterField<ViolatedParameter>[]>(
    () => [
      { id: "parameter", label: "Parameter", type: "text", read: (p) => `${p.code} ${p.name}` },
      { id: "first", label: "Alert Date", type: "day", read: (p) => toDate(p.first) },
      { id: "latest", label: "History Date", type: "day", read: (p) => toDate(p.latest) },
    ],
    []
  )
  return <AlertsGrid rows={rows} columns={columns} filters={filters} search="Search parameters" empty="No Violated Parameters" />
}

type Cycle = ReturnType<typeof merchantCyclesFor>[number]

/** Today's Cycles' columns. A cycle's parameters open DQ Details on just them, as Alert Status' open the whole alert. */
const cycleColumns = (merchant: Merchant): ColumnDef<DataTableFeatures, Cycle>[] => [
  // By the time of day, not the text: "12:06 PM" comes before "06:12 PM".
  { id: "time", accessorFn: (c) => c.time, sortFn: (x, y) => minutesOf(x.original.time) - minutesOf(y.original.time), header: "Time", meta: { cellClassName: "min-w-[110px]" } },
  { id: "queue", accessorFn: (c) => queueName(c.queueId), header: "Queue", meta: { cellClassName: "min-w-[280px]" }, cell: ({ row }) => <QueueLink queueId={row.original.queueId} /> },
  { id: "cycle", accessorFn: (c) => c.cycle, header: "MC File Cycle", meta: { cellClassName: "min-w-[150px]" } },
  {
    id: "violated",
    accessorFn: (c) => c.violated.join(", "),
    header: "MC Parameters",
    meta: { cellClassName: "min-w-[180px]" },
    cell: ({ row: { original: c } }) => (
      <DqDetailsLink
        mid={merchant.mid}
        merchantName={merchant.name}
        queueId={c.queueId}
        codes={c.violated}
        view={{ codes: c.violated, when: `${REPORT_DATE} ${c.time}`, kind: c.reAlerted.length === c.violated.length ? "Re-Alert" : "Alert" }}
      />
    ),
  },
  { id: "score", accessorFn: (c) => c.score, header: "MC Score", meta: { align: "right", cellClassName: "min-w-[120px]" }, cell: ({ row }) => <span className="tabular-nums">{row.original.score}</span> },
]

/** The merchant's cycles today that alerted, one row per cycle and detection queue. */
export function TodaysCycles({ merchant }: { merchant: Merchant }) {
  const all = React.useMemo(() => merchantCyclesFor(merchant), [merchant])
  const columns = React.useMemo(() => cycleColumns(merchant), [merchant])
  const filters = React.useMemo<FilterField<Cycle>[]>(
    () => [
      { id: "cycle", label: "MC File Cycle", type: "enum", options: choices([...new Set(all.map((c) => c.cycle))].sort()), read: (c) => c.cycle },
      { id: "queue", label: "Queue", type: "text", read: (c) => queueName(c.queueId) },
      { id: "violated", label: "MC Parameters", type: "text", read: (c) => c.violated.join(", ") },
      { id: "score", label: "MC Score", type: "number", read: (c) => c.score },
    ],
    [all]
  )
  return <AlertsGrid rows={all} columns={columns} filters={filters} search="Search queues or parameters" empty="No Cycles" />
}

export const RANGES = { "90": "Last 90 Days", "180": "Last 180 Days", "365": "Last 12 Months" } as const
export type Range = keyof typeof RANGES

/**
 * Alert History's range: how far back the history goes, its scope, not a filter (Clear All keeps it). It sits at the end
 * of the Alerts card's tabs row, the row that heads the list it scopes, never in the list's toolbar (owner, 2026-12-07,
 * with aperia-ds5; scripts/range-placement.test.mjs).
 */
export function RangeSelect({ value, onChange, className }: { value: Range; onChange: (range: Range) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Range)}>
      <SelectTrigger className={cn("w-[160px]", className)} aria-label="Range">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(RANGES).map(([k, v]) => (
          <SelectItem key={k} value={k}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type HistoryRow = ReturnType<typeof merchantAlertHistoryFor>[number]
const isVisionWeb = (r: HistoryRow) => getQueue(r.queueId)?.source === "VisionWeb"

/** The merchant's alerts and re-alerts over the range, one row per parameter. The range is set on the card's tabs row. */
export function AlertHistory({ merchant, range }: { merchant: Merchant; range: Range }) {
  const { statuses } = useTitan()
  // Built once per merchant and statuses, so the rows keep their identity between renders.
  const all = React.useMemo(() => {
    const alerts = alertsForMerchant(merchant.mid)
    return merchantAlertHistoryFor(merchant, (queueId) => statuses[alerts.find((a) => a.queueId === queueId)!.id].status)
  }, [merchant, statuses])
  const inRange = React.useMemo(() => all.filter((r) => r.daysAgo <= Number(range)), [all, range])
  // The actions column only when a row in the range has an action, so it does not come and go as users page.
  const hasActions = inRange.some(isVisionWeb)
  const columns = React.useMemo<ColumnDef<DataTableFeatures, HistoryRow>[]>(
    () => [
      { id: "date", accessorFn: (r) => r.dateTime, sortFn: (x, y) => toDate(x.original.dateTime).getTime() - toDate(y.original.dateTime).getTime(), header: "Date and Time", meta: { cellClassName: "min-w-[190px]" } },
      { id: "queue", accessorFn: (r) => queueName(r.queueId), header: "Queue", meta: { cellClassName: "min-w-[280px]" }, cell: ({ row }) => <QueueLink queueId={row.original.queueId} /> },
      { id: "kind", accessorFn: (r) => r.kind, header: "Alert/Re-Alert", meta: { cellClassName: "min-w-[140px]" } },
      {
        id: "params",
        accessorFn: (r) => r.params[0] ?? "",
        header: "Parameter",
        meta: { cellClassName: "min-w-[120px]" },
        // As every parameters cell: the count, opening DQ Details on this alert's parameter, with its own date and kind.
        cell: ({ row: { original: r } }) => (
          <DqDetailsLink
            mid={merchant.mid}
            merchantName={merchant.name}
            queueId={r.queueId}
            codes={r.params}
            view={{ codes: r.params, when: r.dateTime, kind: r.kind }}
          />
        ),
      },
      {
        id: "status",
        accessorFn: (r) => STATUS_LABEL[r.status],
        sortFn: (x, y) => statusRank(x.original.status) - statusRank(y.original.status),
        header: "Work Status",
        meta: { cellClassName: "min-w-[130px]" },
        cell: ({ row }) => (
          <Badge className={STATUS_BADGE[row.original.status]}>
            <StatusIcon status={row.original.status} />
            {STATUS_LABEL[row.original.status]}
          </Badge>
        ),
      },
      ...(hasActions ? [actionsColumn<HistoryRow>((r) => (isVisionWeb(r) ? <OpenInVisionWeb queueId={r.queueId} /> : null))] : []),
    ],
    [hasActions, merchant]
  )
  const filters = React.useMemo<FilterField<HistoryRow>[]>(
    () => [
      { id: "date", label: "Date and Time", type: "day", read: (r) => toDate(r.dateTime) },
      { id: "queue", label: "Queue", type: "text", read: (r) => queueName(r.queueId) },
      { id: "kind", label: "Alert/Re-Alert", type: "enum", options: choices(["Alert", "Re-Alert"]), read: (r) => r.kind },
      { id: "params", label: "Parameter", type: "text", read: (r) => r.params[0] ?? "" },
      { id: "status", label: "Work Status", type: "enum", options: STATUS_CHOICES, read: (r) => STATUS_LABEL[r.status] },
    ],
    []
  )
  return (
    <AlertsGrid
      key={range}
      rows={inRange}
      columns={columns}
      filters={filters}
      search="Search queues or parameters"
      empty="No Alerts"
    />
  )
}

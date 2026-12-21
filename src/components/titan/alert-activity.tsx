"use client"

import * as React from "react"
import { Inbox } from "lucide-react"

import { CardContent } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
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
  WORK_ORDER,
  allAlertsForMerchant,
  getQueue,
  merchantCyclesFor,
  minutesOf,
  type Merchant,
  type WorkStatus,
} from "@/lib/data"
import { useReportDay, useTitan } from "@/lib/store"
import { STATUS_LABEL } from "./badges"
import { DqDetailsLink, OpenInVisionWeb, QueueLink, actionsColumn } from "./links"
import { WorkStatusBadge } from "./work-actions"
import { Dispositions } from "./alert-grid"
import { PersonName } from "./person"
import { aToZ } from "@/lib/filter-order"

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
        <DataTableToolbar table={table} search={{ placeholder: search }} filters={{ fields: aToZ(filters) }} sort={sortFields} className="px-4 pt-4 pb-4" />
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
  const reportDay = useReportDay()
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
        header: "Detection Queue",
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
        accessorFn: (a) => `${reportDay} ${a.time}`,
        sortFn: (x, y) => minutesOf(x.original.time) - minutesOf(y.original.time),
        header: "Last Alert Date",
        meta: { cellClassName: "w-px" },
      },
      { id: "report", accessorFn: () => reportDay, header: "Report Date", meta: { cellClassName: "w-px" } },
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
        header: "Last Updated by",
        meta: { cellClassName: "w-px" },
        cell: ({ row }) => <PersonName name={workOf(row.original).assignee} />,
      },
      ...(hasActions ? [actionsColumn<MerchantAlert>((a) => (a.vwViolated ? <OpenInVisionWeb queueId={a.queueId} /> : null))] : []),
    ],
    [workOf, merchant, hasActions, reportDay]
  )
  const filters = React.useMemo<FilterField<MerchantAlert>[]>(
    () => [
      { id: "status", label: "Work Status", type: "enum", options: STATUS_CHOICES, read: (a) => STATUS_LABEL[workOf(a).status] },
      // Typed, never a list: more queues come.
      { id: "queue", label: "Detection Queue", type: "text", read: (a) => queueName(a.queueId) },
      { id: "violated", label: "Parameters", type: "text", read: (a) => (a.vwViolated ?? a.violated).join(", ") },
      { id: "disposition", label: "Disposition", type: "enum", options: choices(DISPOSITIONS), read: (a) => workOf(a).dispositions ?? [] },
      { id: "assignee", label: "Last Updated by", type: "text", read: (a) => workOf(a).assignee ?? "" },
    ],
    [workOf]
  )
  return <AlertsGrid rows={all} columns={columns} filters={filters} search="Search detection queues or parameters" empty="No Alerts" />
}

type Cycle = ReturnType<typeof merchantCyclesFor>[number]

/** Today's Cycles' columns. A cycle's parameters open DQ Details on just them, as Alert Status' open the whole alert. */
const cycleColumns = (merchant: Merchant, reportDay: string): ColumnDef<DataTableFeatures, Cycle>[] => [
  // By the time of day, not the text: "12:06 PM" comes before "06:12 PM".
  { id: "time", accessorFn: (c) => c.time, sortFn: (x, y) => minutesOf(x.original.time) - minutesOf(y.original.time), header: "Time", meta: { cellClassName: "min-w-[110px]" } },
  { id: "queue", accessorFn: (c) => queueName(c.queueId), header: "Detection Queue", meta: { cellClassName: "min-w-[280px]" }, cell: ({ row }) => <QueueLink queueId={row.original.queueId} /> },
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
        view={{ codes: c.violated, when: `${reportDay} ${c.time}`, kind: c.reAlerted.length === c.violated.length ? "Re-Alert" : "Alert" }}
      />
    ),
  },
  { id: "score", accessorFn: (c) => c.score, header: "MC Score", meta: { align: "right", cellClassName: "min-w-[120px]" }, cell: ({ row }) => <span className="tabular-nums">{row.original.score}</span> },
]

/** The merchant's cycles today that alerted, one row per cycle and detection queue. */
export function TodaysCycles({ merchant }: { merchant: Merchant }) {
  const all = React.useMemo(() => merchantCyclesFor(merchant), [merchant])
  const reportDay = useReportDay()
  const columns = React.useMemo(() => cycleColumns(merchant, reportDay), [merchant, reportDay])
  const filters = React.useMemo<FilterField<Cycle>[]>(
    () => [
      { id: "cycle", label: "MC File Cycle", type: "enum", options: choices([...new Set(all.map((c) => c.cycle))].sort()), read: (c) => c.cycle },
      { id: "queue", label: "Detection Queue", type: "text", read: (c) => queueName(c.queueId) },
      { id: "violated", label: "MC Parameters", type: "text", read: (c) => c.violated.join(", ") },
      { id: "score", label: "MC Score", type: "number", read: (c) => c.score },
    ],
    [all]
  )
  return <AlertsGrid rows={all} columns={columns} filters={filters} search="Search detection queues or parameters" empty="No Cycles" />
}

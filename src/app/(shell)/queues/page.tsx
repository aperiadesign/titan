"use client"

import Link from "next/link"
import { Ellipsis, Minus, Settings2, TrendingDown, TrendingUp } from "lucide-react"

import { Button, PageHeader } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { DataTable, type ColumnDef, type DataTableFeatures } from "aperia-ds5/data-table"
import type { FilterField } from "aperia-ds5/list"
import { cn } from "@/lib/utils"
import { QueueLink, assignmentHref } from "@/components/titan/links"
import { ReportDatePicker } from "@/components/titan/toolbar"
import { QUEUES, alertsForQueue, type QueueSource } from "@/lib/data"
import { summarize, useRows } from "@/lib/use-rows"
import { Amount } from "@/components/titan/numbers"
import { aToZ } from "@/lib/filter-order"
import { HelpMark } from "@/components/titan/parameter-help"
import { formatReportDay, useTitan } from "@/lib/store"
import { formatChange, queueTrend, type QueueTrend } from "@/lib/queue-trend"

type QueueRow = { id: string; name: string; source: QueueSource; trend: QueueTrend | null; reportDay: string } & ReturnType<typeof summarize>

/** A status count; a non-zero count is set in medium weight so the queues with work stand out. A VisionWeb queue's
 * counts are VisionWeb's statuses. */
function Count({ count, suffix = "" }: { count: number; suffix?: string }) {
  return <span className={cn("tabular-nums", !suffix && count > 0 && "font-medium")}>{count}{suffix}</span>
}

/**
 * The queue's actions (Data Table, a row's actions): Queue Assignment, the one used most, as an icon button, and the
 * rest behind More Actions. The queue's name opens its alerted merchants.
 */
function QueueActions({ queue }: { queue: QueueRow }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href={assignmentHref(queue.id)} aria-label={`Detection Queue Assignment, ${queue.name}`}>
              <Settings2 />
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Detection Queue Assignment</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${queue.name}`}>
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>More Actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          {/* Next Queue and Security Report get their own pages later; until then they lead nowhere. */}
          <DropdownMenuItem>Next Queue</DropdownMenuItem>
          <DropdownMenuItem>Security Report</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * The Report Date's alerted merchant count against the 7 days before it (the doc's change requests, a nice to have):
 * the change against the 7-day average, with an arrow so it never rests on color alone. Titan sets no threshold for
 * "unusual" (owner, 2026-12-21). More alerted merchants than usual is the warning, in the destructive color, as a rise
 * is on the MC Score card; a fall keeps the body color, since a drop can mean a late or missing file, not good news
 * (owner, 2026-12-21). The days and the average are in a help mark.
 */
function Trend({ queue }: { queue: QueueRow }) {
  const t = queue.trend
  if (!t) return <span className="text-muted-foreground">—</span>
  const Arrow = t.change > 0 ? TrendingUp : t.change < 0 ? TrendingDown : Minus
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-1 tabular-nums",
          t.change > 0 && "text-destructive",
        )}
      >
        <Arrow className={cn("size-3.5 shrink-0", t.change <= 0 && "text-muted-foreground")} aria-hidden />
        {formatChange(t.change)}
      </span>
      <HelpMark label={`7-Day Trend, ${queue.name}`} title="7-Day Trend">
        <ul>
          <li>
            {queue.reportDay} (Report Date): {queue.total}
          </li>
          <li>7-day average: {t.average}</li>
        </ul>
        <ul className="mt-2">
          {t.days
            .filter((d) => !d.isReportDate)
            .reverse()
            .map((d) => (
              <li key={d.day.getTime()} className="tabular-nums">
                {formatReportDay(d.day)}: {d.count}
              </li>
            ))}
        </ul>
      </HelpMark>
    </span>
  )
}

const columns: ColumnDef<DataTableFeatures, QueueRow>[] = [
  {
    accessorKey: "name", meta: { cellClassName: "min-w-[250px]" },
    header: "Detection Queue",
    // The queue's name opens its alerted merchants.
    cell: ({ row }) => <QueueLink queueId={row.original.id} />,
  },
  // Which system's parameters trigger the queue: a Mastercard queue is worked here, a VisionWeb queue in VisionWeb.
  { accessorKey: "source", meta: { cellClassName: "min-w-[130px]" }, header: "Source" },
  { accessorKey: "total", meta: { align: "right", cellClassName: "min-w-[170px]" }, header: "Alerted Merchants", cell: ({ row }) => <span className="tabular-nums">{row.original.total}</span> },
  // Sorted by the change against the 7-day average: descending puts the biggest jumps first.
  { id: "trend", accessorFn: (q) => q.trend?.change ?? 0, meta: { cellClassName: "min-w-[150px]" }, header: "7-Day Trend", cell: ({ row }) => <Trend queue={row.original} /> },
  { accessorKey: "unworked", meta: { align: "right", cellClassName: "min-w-[120px]" }, header: "Unworked", cell: ({ row }) => <Count count={row.original.unworked} /> },
  { accessorKey: "wip", meta: { align: "right", cellClassName: "min-w-[90px]" }, header: "WIP", cell: ({ row }) => <Count count={row.original.wip} /> },
  { accessorKey: "worked", meta: { align: "right", cellClassName: "min-w-[110px]" }, header: "Worked", cell: ({ row }) => <Count count={row.original.worked} /> },
  { accessorKey: "pctWorked", meta: { align: "right", cellClassName: "min-w-[120px]" }, header: "% Worked", cell: ({ row }) => <Count count={row.original.pctWorked} suffix="%" /> },
  {
    accessorKey: "netAmount", meta: { align: "right", cellClassName: "min-w-[180px]" },
    header: "Today's Net Amount",
   
    cell: ({ row }) => <Amount value={row.original.netAmount} />,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    enableHiding: false,
    enableGlobalFilter: false,
    cell: ({ row }) => <QueueActions queue={row.original} />,
  },
]

const filterFields: FilterField<QueueRow>[] = [
  { id: "name", label: "Detection Queue", type: "text", read: (q) => q.name },
  { id: "source", label: "Source", type: "enum", options: [{ value: "Mastercard", text: "Mastercard" }, { value: "VisionWeb", text: "VisionWeb" }], read: (q) => q.source },
  { id: "total", label: "Alerted Merchants", type: "number", read: (q) => q.total },
  { id: "trend", label: "7-Day Trend", type: "number", read: (q) => q.trend?.change ?? 0 },
  { id: "unworked", label: "Unworked", type: "number", read: (q) => q.unworked },
  { id: "wip", label: "WIP", type: "number", read: (q) => q.wip },
  { id: "worked", label: "Worked", type: "number", read: (q) => q.worked },
  { id: "pctWorked", label: "% Worked", type: "number", read: (q) => q.pctWorked },
  { id: "netAmount", label: "Today's Net Amount", type: "money", read: (q) => q.netAmount },
]

export default function QueueViewPage() {
  // Every queue's alerts, VisionWeb's too.
  const rows = useRows(QUEUES.flatMap((q) => alertsForQueue(q.id)))
  const { reportDate } = useTitan()
  const data: QueueRow[] = QUEUES.map((q) => {
    const summary = summarize(rows.filter((r) => r.alert.queueId === q.id))
    return {
      id: q.id,
      name: q.name,
      source: q.source,
      trend: queueTrend(q.id, summary.total, reportDate),
      reportDay: formatReportDay(reportDate),
      ...summary,
    }
  })

  return (
    <>
      <PageHeader title="Queues" />
      <ReportDatePicker />
      <DataTable
        columns={columns}
        data={data}
        search={{ placeholder: "Search detection queues", column: "name" }}
        filters={{ fields: aToZ(filterFields) }}
        // The standard Sort button, beside headings that sort the same one sort.
        sort
      />
    </>
  )
}

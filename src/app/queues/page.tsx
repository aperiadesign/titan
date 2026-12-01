"use client"

import Link from "next/link"
import { Ellipsis } from "lucide-react"

import { Button, PageHeader } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { DataTable, RecordLink, type ColumnDef, type DataTableFeatures } from "aperia-ds5/data-table"
import type { FilterField } from "aperia-ds5/list"
import { cn } from "@/lib/utils"
import { QueueName, assignmentHref, reportHref } from "@/components/titan/links"
import { ReportDatePicker } from "@/components/titan/toolbar"
import { QUEUES, alertsForQueue } from "@/lib/data"
import { summarize, useRows } from "@/lib/use-rows"
import { Amount } from "@/components/titan/numbers"

type QueueRow = { id: string; name: string } & ReturnType<typeof summarize>

/** A status count; a non-zero count is set in medium weight so the queues with work stand out. */
function Count({ count }: { count: number }) {
  return <span className={cn("tabular-nums", count > 0 && "font-medium")}>{count}</span>
}

/** View Alerted Merchants, then the rest of the queue's actions behind More Actions. */
function QueueActions({ queue }: { queue: QueueRow }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <RecordLink asChild>
        <Link href={reportHref(queue.id)}>View Alerted Merchants</Link>
      </RecordLink>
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
          <DropdownMenuItem asChild>
            <Link href={assignmentHref(queue.id)}>Queue Assignment</Link>
          </DropdownMenuItem>
          {/* Next Queue and Security Report get their own pages later; until then they lead nowhere. */}
          <DropdownMenuItem>Next Queue</DropdownMenuItem>
          <DropdownMenuItem>Security Report</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

// Counts and amounts start at the largest, the order users read them in.
const numeric = { sortDescFirst: true } as const

const columns: ColumnDef<DataTableFeatures, QueueRow>[] = [
  {
    accessorKey: "name", meta: { cellClassName: "min-w-[250px]" },
    header: "Queue",
    // Plain text: the queue's assignment opens from More Actions.
    cell: ({ row }) => <QueueName queueId={row.original.id} />,
  },
  { accessorKey: "total", meta: { align: "right", cellClassName: "min-w-[170px]" }, header: "Alerted Merchants", ...numeric, cell: ({ row }) => <span className="tabular-nums">{row.original.total}</span> },
  { accessorKey: "unworked", meta: { align: "right", cellClassName: "min-w-[120px]" }, header: "Unworked", ...numeric, cell: ({ row }) => <Count count={row.original.unworked} /> },
  { accessorKey: "wip", meta: { align: "right", cellClassName: "min-w-[90px]" }, header: "WIP", ...numeric, cell: ({ row }) => <Count count={row.original.wip} /> },
  { accessorKey: "worked", meta: { align: "right", cellClassName: "min-w-[110px]" }, header: "Worked", ...numeric, cell: ({ row }) => <Count count={row.original.worked} /> },
  { accessorKey: "pctWorked", meta: { align: "right", cellClassName: "min-w-[120px]" }, header: "% Worked", ...numeric, cell: ({ row }) => <span className="tabular-nums">{row.original.pctWorked}%</span> },
  {
    accessorKey: "netAmount", meta: { align: "right", cellClassName: "min-w-[180px]" },
    header: "Today's Net Amount",
    ...numeric,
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
  { id: "name", label: "Queue", type: "text", read: (q) => q.name },
  { id: "total", label: "Alerted Merchants", type: "number", read: (q) => q.total },
  { id: "unworked", label: "Unworked", type: "number", read: (q) => q.unworked },
  { id: "wip", label: "WIP", type: "number", read: (q) => q.wip },
  { id: "worked", label: "Worked", type: "number", read: (q) => q.worked },
  { id: "pctWorked", label: "% Worked", type: "number", read: (q) => q.pctWorked },
  { id: "netAmount", label: "Today's Net Amount", type: "money", read: (q) => q.netAmount },
]

export default function QueueViewPage() {
  const rows = useRows()
  const data: QueueRow[] = QUEUES.map((q) => ({
    id: q.id,
    name: q.name,
    ...summarize(rows.filter((r) => alertsForQueue(q.id).some((a) => a.id === r.alert.id))),
  }))

  return (
    <>
      <PageHeader title="Queues" />
      <ReportDatePicker />
      <DataTable
        columns={columns}
        data={data}
        noun={["queue", "queues"]}
        search={{ placeholder: "Search queues", column: "name" }}
        filters={{ fields: filterFields }}
      />
    </>
  )
}

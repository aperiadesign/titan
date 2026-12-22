"use client"

import * as React from "react"
import Link from "next/link"
import { ExternalLink } from "lucide-react"

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { RecordLink, type ColumnDef, type DataTableFeatures, type RowData } from "aperia-ds5/data-table"
import { getQueue } from "@/lib/data"
import { reportHref } from "@/lib/routes"
import { useTitan, type DqView } from "@/lib/store"
import { QueueSourceLogo } from "./vw-logo"

export { assignmentHref, reportHref } from "@/lib/routes"

/** A queue's name, with its source's mark (Mastercard or VisionWeb), in the library's link look, opening the queue's
 * page: its alerted merchants. */
export function QueueLink({ queueId, className, onClick }: { queueId: string; className?: string; onClick?: () => void }) {
  const queue = getQueue(queueId)
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <QueueSourceLogo queue={queue} />
      <RecordLink asChild className={className}>
        <Link href={reportHref(queueId)} onClick={onClick}>
          {queue?.name}
        </Link>
      </RecordLink>
    </span>
  )
}

/** A queue's name as plain text, with its source's mark (Mastercard or VisionWeb). */
export function QueueName({ queueId }: { queueId: string }) {
  const queue = getQueue(queueId)
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <QueueSourceLogo queue={queue} />
      <span className="truncate">{queue?.name}</span>
    </span>
  )
}

/** "1 Detection Queue", "4 Detection Queues": a count with the name of what it counts, singular for one. */
export const countOf = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * A cell's count of several things, such as "4 Queues", "2 Dispositions" or "3 Parameters": an outline button, as it
 * opens them in place (a popup, or a dialog), not another page. Every count cell is this button, and always names what
 * it counts, also for one, so a column reads the same way down every row.
 */
export const CountButton = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof Button> & { count: number; one: string; many: string }>(
  function CountButton({ count, one, many, ...props }, ref) {
    return (
      <Button ref={ref} variant="outline" size="sm" {...props}>
        <span className="text-sm">
          <span className="tabular-nums">{count}</span> {count === 1 ? one : many}
        </span>
      </Button>
    )
  }
)

/**
 * One queue's alerted parameters, as "3 Parameters", the count button that opens that queue's DQ Details for the
 * merchant, which lists each one with its checks. Its name for a screen reader starts with the codes, such as
 * "P#C2, P#C5, P#C1", then says what it opens.
 */
export function DqDetailsLink({
  mid,
  merchantName,
  queueId,
  codes,
  view,
}: {
  mid: string
  merchantName: string
  queueId: string
  codes: readonly string[]
  /** Opens DQ Details on part of the alert, such as one cycle's parameters. */
  view?: DqView
}) {
  const { openDqDetails } = useTitan()
  return (
    <CountButton
      count={codes.length}
      one="Parameter"
      many="Parameters"
      onClick={() => openDqDetails(mid, queueId, view)}
      aria-label={`${codes.join(", ")}, DQ Details for ${merchantName} in ${getQueue(queueId)?.name}`}
    />
  )
}

/**
 * How Titan opens VisionWeb, and VisionWeb opens Titan: in a new window, every time (owner, 2026-12-18), so each system
 * keeps its own window and analysts move between them without losing their place. The demo has no VisionWeb addresses,
 * so its links lead nowhere; given one, it opens in a window of its own.
 */
export const openVisionWeb = (url?: string) => (e: React.MouseEvent) => {
  e.preventDefault()
  if (url) window.open(url, "_blank", "popup,noopener")
}

/**
 * A row's action for a record worked in VisionWeb, such as a VisionWeb queue's alert or a case: an icon button that opens
 * it there, named by its tooltip and, for a screen reader, by the record (`name`, or the queue's name). A demo link until
 * VisionWeb's address is known, as VW Risk Report is.
 */
export function OpenInVisionWeb({ queueId, name }: { queueId?: string; name?: string }) {
  const what = name ?? (queueId ? getQueue(queueId)?.name : undefined)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" asChild>
          <a href="#" onClick={openVisionWeb()} aria-label={what ? `Open in VisionWeb, ${what}` : "Open in VisionWeb"}>
            <ExternalLink />
          </a>
        </Button>
      </TooltipTrigger>
      <TooltipContent>Open in VisionWeb</TooltipContent>
    </Tooltip>
  )
}

/** A row's action, kept at the right edge (Data Table: a row's actions; ds5 pins a column with id "actions"). Every table
 * with row actions uses it, so they sit and read the same. */
export const actionsColumn = <Row extends RowData>(action: (row: Row) => React.ReactNode): ColumnDef<DataTableFeatures, Row> => ({
  id: "actions",
  enableSorting: false,
  header: () => <span className="sr-only">Actions</span>,
  cell: ({ row }) => action(row.original),
})

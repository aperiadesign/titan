"use client"

import Link from "next/link"
import { BadgeInfo } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { RecordLink } from "aperia-ds5/data-table"
import { getQueue } from "@/lib/data"
import { assignmentHref } from "@/lib/routes"
import { useTitan } from "@/lib/store"
import { McLogo } from "./mc-logo"

export { assignmentHref, reportHref } from "@/lib/routes"

/** A queue's name, with the Mastercard mark when Mastercard powers it, in the library's link look, opening its Queue
 * Assignment. */
export function QueueLink({ queueId, className, onClick }: { queueId: string; className?: string; onClick?: () => void }) {
  const queue = getQueue(queueId)
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {queue?.poweredBy === "Mastercard" && <McLogo />}
      <RecordLink asChild className={className}>
        <Link href={assignmentHref(queueId)} onClick={onClick}>
          {queue?.name}
        </Link>
      </RecordLink>
    </span>
  )
}

/** A queue's name as plain text, with the Mastercard mark when Mastercard powers it. */
export function QueueName({ queueId }: { queueId: string }) {
  const queue = getQueue(queueId)
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {queue?.poweredBy === "Mastercard" && <McLogo />}
      <span className="truncate">{queue?.name}</span>
    </span>
  )
}

/**
 * Beside a row's violated parameters: an icon button that opens DQ Details for that merchant in that detection queue.
 * In the Link color, as anything clickable in a cell is, and named by its tooltip.
 */
export function DqDetailsLink({ mid, merchantName, queueId }: { mid: string; merchantName: string; queueId: string }) {
  const { openDqDetails } = useTitan()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <RecordLink onClick={() => openDqDetails(mid, queueId)} aria-label={`DQ Details for ${merchantName}`} className="shrink-0">
          <BadgeInfo className="size-4" aria-hidden />
        </RecordLink>
      </TooltipTrigger>
      <TooltipContent>DQ Details</TooltipContent>
    </Tooltip>
  )
}

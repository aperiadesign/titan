"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ExternalLink, Eye, Settings2 } from "lucide-react"

import { Badge, Button, PageHeader, Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { AlertGrid, type StatusTab } from "@/components/titan/alert-grid"
import { assignmentHref, openVisionWeb } from "@/components/titan/links"
import { QueueSourceLogo } from "@/components/titan/vw-logo"
import { QueueSummary } from "@/components/titan/queue-summary"
import { ViewToolbar } from "@/components/titan/toolbar"
import { alertsForQueue, getQueue, isWorkable } from "@/lib/data"
import { summarize, useRows } from "@/lib/use-rows"

const TABS: StatusTab[] = ["all", "unworked", "wip", "worked"]

/**
 * A detection queue's own page: its alerted merchants, with Queue Assignment (the queue's settings) in its header. A
 * Mastercard queue is worked here; a VisionWeb queue is view only, as it is worked in VisionWeb.
 */
export function QueueDetail({ queueId }: { queueId: string }) {
  const queue = getQueue(queueId)!
  const workable = isWorkable(queue)
  const rows = useRows(alertsForQueue(queueId))
  const status = useSearchParams().get("status") as StatusTab | null
  const initialTab = status && TABS.includes(status) ? status : "all"

  return (
    <>
      <PageHeader
        title={queue.name}
        media={<QueueSourceLogo queue={queue} size="header" />}
        subtitle={
          workable ? (
            `${queue.source} Detection Queue`
          ) : (
            // Why nothing here can be changed, quietly beside the queue's kind: a badge, with the way out on hover or focus.
            <span className="inline-flex items-center gap-2">
              {queue.source} Detection Queue
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    tabIndex={0}
                    // The same edge as the outline button beside it (Queue Assignment): a soft shadow and a hairline ring.
                    className="border-transparent shadow-sm ring-[0.5px] ring-input"
                  >
                    <Eye data-icon="inline-start" />
                    View Only
                  </Badge>
                </TooltipTrigger>
                <TooltipContent side="right">Set dispositions for this detection queue&apos;s merchants in VisionWeb.</TooltipContent>
              </Tooltip>
            </span>
          )
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={assignmentHref(queueId)}>
                {/* The same icon as Queue Assignment on each row of Queues. */}
                <Settings2 data-icon="inline-start" />
                Detection Queue Assignment
              </Link>
            </Button>
            {!workable && (
              // A VisionWeb queue is worked in VisionWeb: the page's main action takes users there, last as the primary.
              // A demo link, as VW Risk Report on the merchant page is.
              <Button asChild>
                <a href="#" onClick={openVisionWeb()} title="Opens this detection queue in VisionWeb in a new window">
                  Open in VisionWeb
                  <ExternalLink data-icon="inline-end" />
                </a>
              </Button>
            )}
          </>
        }
      />
      <ViewToolbar scope="queue" />
      <QueueSummary s={summarize(rows)} workable={workable} />
      <AlertGrid key={initialTab} rows={rows} scope="queue" initialTab={initialTab} workable={workable} />
    </>
  )
}

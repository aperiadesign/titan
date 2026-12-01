"use client"

import { useSearchParams } from "next/navigation"

import { AlertGrid, type StatusTab } from "@/components/titan/alert-grid"
import { QueueLink } from "@/components/titan/links"
import { PageHeader } from "aperia-ds5"
import { QueueSummary } from "@/components/titan/queue-summary"
import { ViewToolbar } from "@/components/titan/toolbar"
import { alertsForQueue } from "@/lib/data"
import { summarize, useRows } from "@/lib/use-rows"

const TABS: StatusTab[] = ["all", "unworked", "wip", "worked"]

/** One detection queue's Alerted Merchants report. */
export function QueueDetail({ queueId }: { queueId: string }) {
  const rows = useRows(alertsForQueue(queueId))
  const status = useSearchParams().get("status") as StatusTab | null
  const initialTab = status && TABS.includes(status) ? status : "all"

  return (
    <>
      <PageHeader title="Alerted Merchants" properties={[["Queue", <QueueLink key="queue" queueId={queueId} />]]} />
      <ViewToolbar scope="queue" />
      <QueueSummary s={summarize(rows)} />
      <AlertGrid key={initialTab} rows={rows} scope="queue" initialTab={initialTab} />
    </>
  )
}

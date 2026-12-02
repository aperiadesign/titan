import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { QUEUES, getQueue } from "@/lib/data"
import { QueueDetail } from "./queue-detail"

export function generateStaticParams() {
  return QUEUES.map((q) => ({ queueId: q.id }))
}

/** The tab title: the queue, under Queues. */
export async function generateMetadata({ params }: { params: Promise<{ queueId: string }> }): Promise<Metadata> {
  const { queueId } = await params
  return { title: `${getQueue(queueId)?.name ?? "Queue"} · Queues` }
}

export default async function QueuePage({ params }: { params: Promise<{ queueId: string }> }) {
  const { queueId } = await params
  if (!getQueue(queueId)) notFound()
  // The report reads ?status= for the tab a Queues count links to, which needs a Suspense boundary.
  return (
    <Suspense>
      <QueueDetail queueId={queueId} />
    </Suspense>
  )
}

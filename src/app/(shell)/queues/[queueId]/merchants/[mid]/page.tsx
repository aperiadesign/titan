import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { QUEUES, alertsForQueue, getMerchant, getQueue } from "@/lib/data"
import { MerchantDetail } from "@/app/(shell)/merchants/[mid]/merchant-detail"

/** Every merchant a queue alerted on, under that queue. */

/** The tab title: the page, never the merchant's name (the doc's change requests: users recognize the merchant's page; owner named it Merchant Details, 2026-12-18). */
export const metadata: Metadata = { title: "Merchant Details" }

export function generateStaticParams() {
  return QUEUES.flatMap((q) => [...new Set(alertsForQueue(q.id).map((a) => a.mid))].map((mid) => ({ queueId: q.id, mid })))
}

/**
 * A merchant opened from a queue: the same merchant page as under Alerted Merchants, at the queue's address, so the
 * sidebar stays on Queues and Back returns to the queue. Only a merchant the queue alerted on sits under it.
 */
export default async function QueueMerchantPage({ params }: { params: Promise<{ queueId: string; mid: string }> }) {
  const { queueId, mid } = await params
  if (!getQueue(queueId) || !getMerchant(mid) || !alertsForQueue(queueId).some((a) => a.mid === mid)) notFound()
  return <MerchantDetail mid={mid} />
}

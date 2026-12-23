import { notFound } from "next/navigation"
import { alertsForQueue, getMerchant, getQueue } from "@/lib/data"
import { CasePage } from "@/components/titan/case-page"

/** A case on its own page, under the merchant at the queue's address: the same case page as under Alerted Merchants. */
export default async function QueueCaseRoute({ params }: { params: Promise<{ queueId: string; mid: string; caseId: string }> }) {
  const { queueId, mid, caseId } = await params
  if (!getQueue(queueId) || !getMerchant(mid) || !alertsForQueue(queueId).some((a) => a.mid === mid)) notFound()
  return <CasePage mid={mid} id={caseId} />
}

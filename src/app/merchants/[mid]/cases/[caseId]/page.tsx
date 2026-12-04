import { notFound } from "next/navigation"
import { getMerchant } from "@/lib/data"
import { CasePage } from "@/components/titan/case-pane"

/** A case on its own page. Cases live in the session's store, so the page reads it there; a missing one says so. */
export default async function CaseRoute({ params }: { params: Promise<{ mid: string; caseId: string }> }) {
  const { mid, caseId } = await params
  if (!getMerchant(mid)) notFound()
  return <CasePage mid={mid} id={caseId} />
}

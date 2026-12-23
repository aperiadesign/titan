"use client"

import { AlertGrid } from "@/components/titan/alert-grid"
import { PageHeader } from "aperia-ds5"
import { ViewToolbar } from "@/components/titan/toolbar"
import { ALL_ALERTS } from "@/lib/data"
import { useRows } from "@/lib/use-rows"

export default function MerchantViewPage() {
  // Every merchant any queue alerted on, Mastercard's and VisionWeb's.
  const rows = useRows(ALL_ALERTS)
  return (
    <>
      <PageHeader title="Alerted Merchants" />
      <ViewToolbar scope="merchant" />
      <AlertGrid rows={rows} scope="merchant" />
    </>
  )
}

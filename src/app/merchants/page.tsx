"use client"

import { AlertGrid } from "@/components/titan/alert-grid"
import { PageHeader } from "aperia-ds5"
import { ViewToolbar } from "@/components/titan/toolbar"
import { useRows } from "@/lib/use-rows"

export default function MerchantViewPage() {
  const rows = useRows()
  return (
    <>
      <PageHeader title="Alerted Merchants" />
      <ViewToolbar scope="merchant" />
      <AlertGrid rows={rows} scope="merchant" />
    </>
  )
}

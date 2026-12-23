import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MERCHANTS, getMerchant } from "@/lib/data"
import { MerchantDetail } from "./merchant-detail"


/** The tab title: the page, never the merchant's name (the doc's change requests: users recognize the merchant's page; owner named it Merchant Details, 2026-12-18). */
export const metadata: Metadata = { title: "Merchant Details" }

export function generateStaticParams() {
  return MERCHANTS.map((m) => ({ mid: m.mid }))
}

export default async function MerchantPage({ params }: { params: Promise<{ mid: string }> }) {
  const { mid } = await params
  if (!getMerchant(mid)) notFound()
  return <MerchantDetail mid={mid} />
}

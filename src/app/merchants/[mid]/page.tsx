import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { MERCHANTS, getMerchant } from "@/lib/data"
import { MerchantDetail } from "./merchant-detail"

export function generateStaticParams() {
  return MERCHANTS.map((m) => ({ mid: m.mid }))
}

/** The tab title: the merchant, under Alerted Merchants. */
export async function generateMetadata({ params }: { params: Promise<{ mid: string }> }): Promise<Metadata> {
  const { mid } = await params
  return { title: `${getMerchant(mid)?.name ?? "Merchant"} · Alerted Merchants` }
}

export default async function MerchantPage({ params }: { params: Promise<{ mid: string }> }) {
  const { mid } = await params
  if (!getMerchant(mid)) notFound()
  return <MerchantDetail mid={mid} />
}

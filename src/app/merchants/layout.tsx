import type { Metadata } from "next"

/** The tab title for Alerted Merchants and every page under it, such as a merchant's: the feature, not the record. */
export const metadata: Metadata = { title: { default: "Alerted Merchants", template: "%s · Aperia Risk" } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}

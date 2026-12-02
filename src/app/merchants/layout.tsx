import type { Metadata } from "next"

/** The tab title for Alerted Merchants; a page under it sets its own, such as a merchant's name. */
export const metadata: Metadata = { title: { default: "Alerted Merchants", template: "%s · Aperia Risk" } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}

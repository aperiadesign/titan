import type { Metadata } from "next"

/** The tab title for Queues and every page under it, such as a queue's: the feature, not the record. */
export const metadata: Metadata = { title: { default: "Queues", template: "%s · Aperia Risk" } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}

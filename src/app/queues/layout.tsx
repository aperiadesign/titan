import type { Metadata } from "next"

/** The tab title for Queues; a page under it sets its own, such as a queue's name. */
export const metadata: Metadata = { title: { default: "Queues", template: "%s · Aperia Risk" } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}

"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { AppContent, AppHeader } from "aperia-ds5"
import { getQueue } from "@/lib/data"
import { reportHref } from "@/lib/routes"

type Crumb = { label: string; href?: string }

/**
 * The crumbs before a page's own title, worked out from the address. Each page's PageHeader title fills the last crumb.
 * A section's own page (Queues, Alerted Merchants) has none.
 */
function crumbsFor(pathname: string): Crumb[] {
  const queues = { label: "Queues", href: "/queues" }
  // A queue's page is its alerted merchants; its Queue Assignment sits under it.
  const assignment = pathname.match(/^\/queues\/([^/]+)\/assignment$/)
  if (assignment) {
    const queue = getQueue(assignment[1])
    return queue ? [queues, { label: queue.name, href: reportHref(queue.id) }] : [queues]
  }
  if (/^\/queues\/[^/]+/.test(pathname)) return [queues]
  if (/^\/merchants\/[^/]+/.test(pathname)) return [{ label: "Alerted Merchants", href: "/merchants" }]
  return []
}

/** The pane header (breadcrumb) and the page column, wired once in the layout for every page. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <AppHeader crumbs={crumbsFor(pathname)} link={Link}>
      <AppContent>{children}</AppContent>
    </AppHeader>
  )
}

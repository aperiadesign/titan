"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { AppContent, AppHeader } from "aperia-ds5"
import { getMerchant, getQueue } from "@/lib/data"
import { reportHref } from "@/lib/routes"

type Crumb = { label: string; href?: string }

const MERCHANTS_CRUMB = { label: "Alerted Merchants", href: "/merchants" }

/** The crumbs before a case's title, in its pane or on its page: a case is reached only through its merchant. */
export function caseCrumbs(mid: string): Crumb[] {
  const merchant = getMerchant(mid)
  return merchant ? [MERCHANTS_CRUMB, { label: merchant.name, href: `/merchants/${merchant.mid}` }] : [MERCHANTS_CRUMB]
}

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
  const onCase = pathname.match(/^\/merchants\/([^/]+)\/cases\/[^/]+$/)
  if (onCase) return caseCrumbs(onCase[1])
  if (/^\/merchants\/[^/]+/.test(pathname)) return [MERCHANTS_CRUMB]
  return []
}

/** The pane header (breadcrumb) and the page column, wired once in the layout for every page. `end` is the pane's own
 * control, such as its close button when another pane sits beside it. */
export function AppFrame({ end, children }: { end?: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <AppHeader crumbs={crumbsFor(pathname)} link={Link} end={end}>
      {/* A new page starts at its top: the layout keeps this scroll area between pages, so a new one per address. */}
      <AppContent key={pathname}>{children}</AppContent>
    </AppHeader>
  )
}

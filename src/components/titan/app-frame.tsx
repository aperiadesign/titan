"use client"

import { usePathname } from "next/navigation"

import { AppPaneContent, FullWidth } from "aperia-ds5"

/**
 * The page column, wired once in the layout for every page. Titan has no pane header and no breadcrumb (owner,
 * 2026-12-03): each page names itself in its PageHeader, and the sidebar is the way between sections. A pane's own
 * control, such as its Close while another pane sits beside it, is in its PageHeader's menu slot. Every page fills the
 * pane, not ds5's centered 1440px column (owner, 2026-12-10): Titan's grids have many columns.
 */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  // A new page starts at its top: the layout keeps this scroll area between pages, so a new one per address.
  return (
    <AppPaneContent key={pathname}>
      <FullWidth />
      {children}
    </AppPaneContent>
  )
}

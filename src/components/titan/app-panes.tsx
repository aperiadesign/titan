"use client"

import * as React from "react"

import { AppFrame } from "./app-frame"
import { PaneWindow } from "./pane-window"

/**
 * The one pane in Main Content: the page. Titan has no split view (owner, 2026-12-11): a record, such as a case, opens on
 * its own page, as aperia-ds5 0.5.0-beta.2 asks.
 */
export function AppPanes({ children }: { children: React.ReactNode }) {
  return (
    // The pane is a window: a sheet opened from it opens in it (PaneWindow, a pilot).
    <PaneWindow>
      <AppFrame>{children}</AppFrame>
    </PaneWindow>
  )
}

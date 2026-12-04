// How wide a side pane may be, such as the case pane beside a merchant's page. No imports, so its test runs it as it is.

/** In px: the side pane's least width, the page's least width beside it, the gap between them, and a key press's step. */
export const PANE = { min: 360, pageMin: 480, gap: 8, step: 16 } as const

/** A width users dragged to, kept between the side pane's least width and what leaves the page its own. */
export function clampPaneWidth(width: number, total: number) {
  const max = Math.max(PANE.min, total - PANE.pageMin - PANE.gap)
  return Math.min(Math.max(width, PANE.min), max)
}

/** Users' width for the side pane: px they dragged to, "half" for an even split, or null for its opening share. */
export type PaneWidth = number | "half" | null

/** Read back from storage: a number of px, "half", or null for anything else. */
export function parsePaneWidth(stored: string | null): PaneWidth {
  if (stored === "half") return "half"
  return Number(stored) || null
}

/**
 * The width after a key on the handle, or null for a key that does not resize: ← widens the pane (its edge moves left),
 * → narrows it, Home makes it its narrowest and End its widest, as a separator's keys do.
 */
export function nudgePaneWidth(width: number, key: string, total: number): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampPaneWidth(width + PANE.step, total)
    case "ArrowRight":
      return clampPaneWidth(width - PANE.step, total)
    case "Home":
      return clampPaneWidth(PANE.min, total)
    case "End":
      return clampPaneWidth(Infinity, total)
    default:
      return null
  }
}

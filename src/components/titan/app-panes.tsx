"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { GripVertical } from "lucide-react"

import { cn } from "@/lib/utils"
import { useTitan } from "@/lib/store"
import { AppFrame } from "./app-frame"
import { CasePane, PaneClose } from "./case-pane"
import { PaneWindow } from "./pane-window"
import { caseHref } from "@/lib/routes"
import { PANE, clampPaneWidth, nudgePaneWidth, parsePaneWidth, type PaneWidth } from "@/lib/pane-width"

const STORAGE_KEY = "titan.casePaneWidth"

/**
 * The panes in Main Content: the page, and beside it the case open from a merchant's page, if any. The case pane opens
 * at a fixed share at the right, and users drag the gap between the panes to resize it; the width is kept for the next
 * case. On a phone, where two panes do not fit, the case takes the screen until it is closed.
 */
export function AppPanes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { casePane, closeCase } = useTitan()
  // The case belongs to its merchant's page: leaving the page closes it.
  const open = casePane && pathname === `/merchants/${casePane.mid}` ? casePane : null
  React.useEffect(() => {
    if (casePane && !open) closeCase()
  }, [casePane, open, closeCase])

  // The width users chose: px they dragged to, or "half" after a double-click; none until they resize, so the pane opens
  // at its share. Read from storage at once: the case pane only opens on a click, never in the server's render, so
  // nothing on screen differs at hydration.
  const [width, setWidth] = React.useState<PaneWidth>(() => {
    if (typeof window === "undefined") return null
    try {
      return parsePaneWidth(localStorage.getItem(STORAGE_KEY))
    } catch {
      return null
    }
  })
  const save = (next: PaneWidth) => {
    setWidth(next)
    try {
      if (next) localStorage.setItem(STORAGE_KEY, next === "half" ? next : String(Math.round(next)))
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage may be off; the width still holds until the page reloads.
    }
  }

  return (
    <>
      {/* Each pane is a window: a sheet opened from it opens in it (PaneWindow, a pilot). */}
      <PaneWindow className={cn(open && "max-md:hidden")}>
        {/* With the case beside it, the page closes too, leaving the case: on its own page, the only pane. */}
        <AppFrame end={open && <PaneClose label="Close Merchant" onClick={() => router.push(caseHref(open.mid, open.id))} />}>
          {children}
        </AppFrame>
      </PaneWindow>
      {open && (
        <>
          <PaneResizer width={width} onResize={save} />
          <CasePane
            key={open.id}
            mid={open.mid}
            id={open.id}
            // The page keeps at least its least width beside it (PANE.pageMin), however wide the case is dragged.
            className={cn(
              "md:flex-none md:min-w-[22.5rem] md:max-w-[calc(100%-30rem-0.5rem)]",
              width === null && "md:w-[min(32rem,45%)]",
              // An even split stays even as the window resizes: half of what the panes share, the gap taken out.
              width === "half" && "md:w-[calc((100%-0.5rem)/2)]",
              typeof width === "number" && "md:w-(--pane-w)"
            )}
            style={typeof width === "number" ? ({ "--pane-w": `${width}px` } as React.CSSProperties) : undefined}
          />
        </>
      )}
    </>
  )
}

/**
 * The handle in the 8px gap between two panes: drag it, or focus it and press ← and →, to resize the pane after it.
 * Double-click splits the two panes evenly. A separator to assistive tech, with the pane's width as its value.
 */
function PaneResizer({ width, onResize }: { width: PaneWidth; onResize: (width: PaneWidth) => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = React.useState(false)
  // The width during a drag. It moves only the pane's own width, straight on the page, so nothing re-renders while
  // users drag (each re-render redrew the whole case, its editor included); the width is kept once, on release.
  const dragged = React.useRef<number | null>(null)
  const pane = () => ref.current?.nextElementSibling as HTMLElement | null | undefined
  // The pane's width now, read from the page unless users dragged it to a number of px.
  const current = () =>
    typeof width === "number" ? width : (ref.current?.nextElementSibling?.getBoundingClientRect().width ?? PANE.min)
  const bounds = () => ref.current?.parentElement?.getBoundingClientRect().width ?? 0

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize Case Pane"
      aria-valuenow={typeof width === "number" ? Math.round(width) : undefined}
      aria-valuemin={PANE.min}
      tabIndex={0}
      className={cn(
        // Exactly over the gap between the panes: as wide as the gap, its margins taking back the gap it adds.
        "group/resizer relative hidden w-2 shrink-0 cursor-col-resize touch-none outline-none md:-mx-2 md:flex md:justify-center",
        // Easier to catch than the 8px gap: 4px more on each side, over the panes' rounded edges.
        "after:absolute after:inset-y-0 after:-inset-x-1 after:content-['']",
        dragging && "select-none"
      )}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      }}
      onPointerMove={(e) => {
        if (!dragging) return
        const box = e.currentTarget.parentElement!.getBoundingClientRect()
        dragged.current = clampPaneWidth(box.right - e.clientX - 4, box.width)
        const el = pane()
        if (el) el.style.width = `${dragged.current}px`
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture(e.pointerId)
        setDragging(false)
        // Kept, then handed back to the pane's classes, in the same render, so nothing jumps.
        if (dragged.current !== null) onResize(dragged.current)
        dragged.current = null
        pane()?.style.removeProperty("width")
      }}
      onDoubleClick={() => onResize("half")}
      onKeyDown={(e) => {
        const next = nudgePaneWidth(current(), e.key, bounds())
        if (next === null) return
        e.preventDefault()
        onResize(next)
      }}
    >
      {/* The whole edge lights up on hover, focus and drag, so users see what they are moving. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-sidebar-foreground/80 opacity-0 transition-opacity",
          "group-hover/resizer:opacity-100 group-focus-visible/resizer:bg-ring group-focus-visible/resizer:opacity-100",
          dragging && "opacity-100"
        )}
      />
      {/* A grip halfway down, with the line: shown on hover, focus and drag, so the gap stays plain until users reach
          for it. */}
      <span
        aria-hidden
        className={cn(
          "relative z-10 my-auto flex h-8 w-3 items-center justify-center rounded-sm border bg-background text-muted-foreground shadow-xs",
          "opacity-0 transition-opacity group-hover/resizer:opacity-100 group-focus-visible/resizer:opacity-100",
          dragging && "opacity-100"
        )}
      >
        <GripVertical className="size-3" />
      </span>
    </div>
  )
}

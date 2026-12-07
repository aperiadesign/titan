"use client"

// The pane as a window: a pilot, built ahead of aperia-ds5 (whose sheets cover the whole window) to learn whether a pane
// that holds its own sheets works for analysts, before it moves there. A sheet opened from a pane opens inside that pane
// and blocks only it: the pane under it is dimmed and inert, and every other pane stays in view and in use, as another
// window would. The form inside is aperia-ds5's own (SheetForm, its header, Cancel and footer); only the frame is built
// here, on the same Radix Dialog aperia-ds5 builds its sheet on. On a phone a pane is the whole screen, so nothing changes
// there. Self-contained on purpose, so aperia-ds5 can take it as it is.

import * as React from "react"
import { Dialog } from "radix-ui"
import { X } from "lucide-react"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription } from "aperia-ds5"
import { AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AppPane, Button } from "aperia-ds5"
import { SheetClose, SheetDescription, SheetHeader, SheetTitle } from "aperia-ds5"
import { cn } from "@/lib/utils"

type Layer = { element: HTMLElement | null; setBusy: (busy: boolean) => void }
const PaneLayer = React.createContext<Layer | null>(null)

/**
 * A pane that holds its own sheets: aperia-ds5's AppPane, with a layer over it that a PaneSheet opens in. While one is
 * open, the pane's content is inert, so neither a pointer nor Tab reaches it.
 */
export function PaneWindow({ className, children, onScroll, ...props }: React.ComponentProps<typeof AppPane>) {
  const [element, setElement] = React.useState<HTMLDivElement | null>(null)
  const [busy, setBusy] = React.useState(false)
  const layer = React.useMemo(() => ({ element, setBusy }), [element])
  return (
    <AppPane
      className={className}
      // A pane scrolls inside its content, never itself: a focus that scrolls it to show a sheet's field is undone, so
      // the pane never shifts under its sheet.
      onScroll={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.scrollTo({ left: 0, top: 0 })
        onScroll?.(e)
      }}
      {...props}
    >
      <PaneLayer value={layer}>
        {/* display: contents, so the pane lays out its header and content as before. */}
        <div className="contents" inert={busy}>
          {children}
        </div>
      </PaneLayer>
      <div ref={setElement} data-slot="pane-layer" className="contents" />
    </AppPane>
  )
}

/** The form inside reports whether something was typed, so closing asks first, as aperia-ds5's FormSheet does. */
const ReportDirty = React.createContext<(dirty: boolean) => void>(() => {})

/** Called by the form in a PaneSheet with its `form.dirty`. Outside one, it does nothing. */
export function useReportDirty(dirty: boolean) {
  const report = React.use(ReportDirty)
  React.useEffect(() => report(dirty), [report, dirty])
}

/**
 * aperia-ds5's FormSheet, inside the pane it opens from: the same header, form and footer, floating 16px in from the
 * pane's edges (edge to edge on a phone), over the pane dimmed. Closing by Cancel, the ×, Escape or the dimmed pane asks
 * first with Unsaved Changes once something was typed. A click in another pane leaves it open, as another window would.
 */
export function PaneSheet({
  open,
  onOpenChange,
  title,
  description,
  actions,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  /** Header buttons on the title's line, before its ×, such as Open in Split View. */
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const layer = React.use(PaneLayer)
  const dirty = React.useRef(false)
  const report = React.useCallback((d: boolean) => {
    dirty.current = d
  }, [])
  const [asking, setAsking] = React.useState(false)
  const setBusy = layer?.setBusy

  React.useEffect(() => {
    if (!setBusy) return
    setBusy(open)
    return () => setBusy(false)
  }, [open, setBusy])

  function request(next: boolean) {
    if (next) return onOpenChange(true)
    if (dirty.current) setAsking(true)
    else onOpenChange(false)
  }

  // Until the pane's layer is on the page there is nowhere to open: never fall back to the page's body.
  if (!layer?.element) return null
  return (
    <>
      <Dialog.Root open={open} onOpenChange={request} modal={false}>
        {/* Rendered in the pane's layer, not the page's body: the pane is its window. */}
        <Dialog.Portal container={layer.element}>
          {open && (
            // The pane dimmed under the sheet; a click on it closes the sheet, as on a window's sheet.
            <div
              aria-hidden
              className="absolute inset-0 z-40 bg-overlay duration-100 animate-in fade-in-0"
              onClick={() => request(false)}
            />
          )}
          <Dialog.Content
            data-slot="sheet-content"
            data-side="right"
            {...(description === undefined && { "aria-describedby": undefined })}
            className={cn(
              "absolute inset-0 z-50 flex flex-col gap-0 bg-background bg-clip-padding text-sm text-foreground shadow-lg",
              "md:inset-4 md:left-auto md:w-[calc(100%-2rem)] md:max-w-xl md:rounded-xl md:ring-[0.5px] md:ring-border",
              "duration-200 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-10",
              "data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-10"
            )}
            // Another pane is another window: working there leaves this sheet open.
            onInteractOutside={(e) => e.preventDefault()}
            onFocusOutside={(e) => e.preventDefault()}
            // Focus starts in the form's first field, as aperia-ds5's sheet does, not on the close button. Without
            // preventScroll the browser scrolls the pane sideways to show a field still sliding in from its right edge,
            // and the whole pane jumps (the pane hides its overflow, but code can still scroll it).
            onOpenAutoFocus={(e) => {
              e.preventDefault()
              const content = e.currentTarget as HTMLElement
              const field = content.querySelector<HTMLElement>(
                "fieldset input:not([type=hidden]), fieldset button[role=combobox], fieldset textarea, fieldset [contenteditable=true]"
              )
              ;(field ?? content).focus({ preventScroll: true })
            }}
          >
            {actions ? (
              // The title keeps its line and ends in "…"; the actions sit after it, before the ×, without growing the header.
              <SheetHeader className="flex-row items-center gap-2 pr-12">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <SheetTitle className="pr-0">{title}</SheetTitle>
                  {description !== undefined && <SheetDescription>{description}</SheetDescription>}
                </div>
                <div className="-my-1.5 flex shrink-0 items-center gap-2">{actions}</div>
              </SheetHeader>
            ) : (
              <SheetHeader>
                <SheetTitle>{title}</SheetTitle>
                {description !== undefined && <SheetDescription>{description}</SheetDescription>}
              </SheetHeader>
            )}
            <SheetClose asChild>
              <Button variant="ghost" size="icon-sm" className="absolute top-3.5 right-3" aria-label="Close">
                <X />
              </Button>
            </SheetClose>
            <ReportDirty value={report}>{children}</ReportDirty>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {/* Unsaved Changes, worded as aperia-ds5's FormSheet asks. It still covers the whole window: aperia-ds5's
          AlertDialog cannot open in a pane yet. */}
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
            <AlertDialogDescription>You have unsaved changes. Do you want to discard your changes?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => onOpenChange(false)}>
              Discard Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

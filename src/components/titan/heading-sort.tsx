"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { ArrowDownWideNarrow, ArrowUpDown, ArrowUpNarrowWide } from "lucide-react"

import { Button, SortControl, TableHead } from "aperia-ds5"
import { UNSORTED, sortRows, type SortField, type SortState } from "aperia-ds5/list"
import { cn } from "@/lib/utils"

/**
 * Sorting for a table inside a titled card, which DataTable cannot hold (its own box has no header), the same as Data
 * Table's: a Sort button in the card's header and sorting headings whose ⇅ shows on hover or focus (a sorted heading
 * shows its arrow). One cycle for every column: ascending, then descending, then the list's own order. A right-aligned
 * column puts its arrow first, so the label ends on the values' edge.
 *
 * Put `sortControl` in the card's header (CardAction), or wrap it in `<HeaderSort>` when the card is built elsewhere
 * (a server component) with a `<SortSlot>` around it and a `<SortSlotTarget />` in its header.
 */
export function useHeadingSort<Row>(rows: Row[], fields: readonly SortField<Row>[], onSort?: () => void) {
  const [state, setState] = React.useState<SortState>(UNSORTED)
  const sorted = React.useMemo(() => sortRows(rows, fields, state), [rows, fields, state])

  const change = (next: SortState) => {
    setState(next)
    onSort?.()
  }

  const press = (field: SortField<Row>) => {
    setState((s) =>
      s.by !== field.value
        ? { by: field.value, direction: "asc" }
        : s.direction === "asc"
          ? { by: field.value, direction: "desc" }
          : UNSORTED
    )
    onSort?.()
  }

  /** A sorting heading cell for the field named `value`. */
  const head = (value: string, className?: string) => {
    const field = fields.find((f) => f.value === value)!
    const direction = state.by === value ? state.direction : undefined
    const Arrow = !direction ? ArrowUpDown : direction === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow
    // A right-aligned column (numbers) puts its arrow first, so the label lines up with the numbers, as DataTable does.
    const end = /\btext-right\b/.test(className ?? "")
    const icon = (
      <Arrow
        data-icon={end ? "inline-start" : "inline-end"}
        data-sort-icon={direction ?? "none"}
        className={cn(
          !direction && "text-muted-foreground",
          // An unsorted heading's ⇅ shows on hover (never on touch) or keyboard focus, on every Titan grid.
          !direction && "opacity-0 group-hover/heading:opacity-100 group-focus-visible/sort:opacity-100"
        )}
      />
    )
    return (
      <TableHead
        className={cn("group/heading", className)}
        aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
      >
        <Button variant="ghost" className={cn("group/sort", end ? "-mr-2.5" : "-ml-2.5")} onClick={() => press(field)}>
          {end && icon}
          {field.label}
          {!end && icon}
        </Button>
      </TableHead>
    )
  }

  const sortControl = <SortControl fields={fields as SortField<Row>[]} value={state} onChange={change} />

  return { sorted, head, sortControl }
}

const SlotContext = React.createContext<{ el: HTMLElement | null; setEl: (el: HTMLElement | null) => void } | null>(null)

/** Around a card whose table's Sort button goes in its header, when the card and the table are built apart. */
export function SortSlot({ children }: { children: React.ReactNode }) {
  const [el, setEl] = React.useState<HTMLElement | null>(null)
  return <SlotContext.Provider value={{ el, setEl }}>{children}</SlotContext.Provider>
}

/** Where the Sort button lands, in the card's header (inside CardAction). */
export function SortSlotTarget() {
  const slot = React.useContext(SlotContext)
  return <div ref={slot?.setEl} className="flex items-center" />
}

/** Sends a table's Sort button to its card's `SortSlotTarget`. */
export function HeaderSort({ children }: { children: React.ReactNode }) {
  const slot = React.useContext(SlotContext)
  return slot?.el ? createPortal(children, slot.el) : null
}

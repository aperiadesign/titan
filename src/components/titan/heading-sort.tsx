"use client"

import * as React from "react"
import { ArrowDownWideNarrow, ArrowUpDown, ArrowUpNarrowWide } from "lucide-react"

import { Button, TableHead } from "aperia-ds5"
import { UNSORTED, sortRows, type SortField, type SortState } from "aperia-ds5/list"
import { cn } from "@/lib/utils"

/**
 * Titan sorts tables from their column headings, with no Sort button. DataTable does this itself; this is the same
 * heading for a table inside a titled card, which DataTable cannot hold (its own box has no header). It follows the
 * library's heading: a ghost button, a muted ⇅ at rest, the column's own direction first, then the other, then the
 * list's own order.
 */
export function useHeadingSort<Row>(rows: Row[], fields: readonly SortField<Row>[], onSort?: () => void) {
  const [state, setState] = React.useState<SortState>(UNSORTED)
  const sorted = React.useMemo(() => sortRows(rows, fields, state), [rows, fields, state])

  const press = (field: SortField<Row>) => {
    const starts = field.starts ?? "asc"
    setState((s) =>
      s.by !== field.value
        ? { by: field.value, direction: starts }
        : s.direction === starts
          ? { by: field.value, direction: starts === "asc" ? "desc" : "asc" }
          : UNSORTED
    )
    onSort?.()
  }

  /** A sorting heading cell for the field named `value`. */
  const head = (value: string, className?: string) => {
    const field = fields.find((f) => f.value === value)!
    const direction = state.by === value ? state.direction : undefined
    const Arrow = !direction ? ArrowUpDown : direction === "asc" ? ArrowUpNarrowWide : ArrowDownWideNarrow
    return (
      <TableHead
        className={className}
        aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
      >
        <Button variant="ghost" className="-mx-2.5" onClick={() => press(field)}>
          {field.label}
          <Arrow data-icon="inline-end" className={cn(!direction && "text-muted-foreground")} />
        </Button>
      </TableHead>
    )
  }

  return { sorted, head }
}

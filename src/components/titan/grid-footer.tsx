"use client"

import * as React from "react"

import { CardFooter, ListPager } from "aperia-ds5"
import { PAGE_SIZE, pageRows } from "aperia-ds5/list"

/** A card table's page and page size: 25 rows to start; a new sort, range or page size goes back to page 1. */
export function usePaging<Row>(rows: Row[]) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(PAGE_SIZE)
  // New rows (a new sort or range) start again at page 1.
  const [shown, setShown] = React.useState(rows)
  if (shown !== rows) {
    setShown(rows)
    setPage(1)
  }
  const last = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, last)
  return {
    rows: pageRows(rows, current, pageSize),
    pager: {
      page: current,
      pageSize,
      total: rows.length,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size)
        setPage(1)
      },
    },
  }
}

/**
 * The footer under a table in a card, the same as DataTable's: on the card's white and as tall as a row, the count at
 * its left, the pages once the rows run past one page, and Rows per Page at its right. Wrap the table and this footer
 * in one `flex flex-col` block, so the card's gap between its parts does not open between the last row and the footer.
 */
export function GridFooter({
  noun,
  ...pager
}: ReturnType<typeof usePaging>["pager"] & { noun: readonly [string, string] }) {
  return (
    <CardFooter className="bg-card py-2">
      <ListPager {...pager} noun={noun} />
    </CardFooter>
  )
}

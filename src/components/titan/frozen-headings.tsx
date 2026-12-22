"use client"

import * as React from "react"

/** The nearest box that scrolls up and down: the page's content, or a dialog's body. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.dataset.slot === "table-container") continue
    const { overflowY } = getComputedStyle(p)
    if ((overflowY === "auto" || overflowY === "scroll") && p.scrollHeight > p.clientHeight) return p
  }
  return null
}

/** The fill behind the table, so rows that scroll under the heading do not show through it. */
function fillOf(el: HTMLElement): string {
  for (let p: HTMLElement | null = el; p; p = p.parentElement) {
    const bg = getComputedStyle(p).backgroundColor
    if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") return bg
  }
  return ""
}

function freeze(table: HTMLTableElement) {
  const head = table.tHead
  const last = table.tBodies[table.tBodies.length - 1]?.lastElementChild as HTMLElement | null | undefined
  if (!head) return
  const scroller = scrollerOf(table)
  const top = scroller ? scroller.getBoundingClientRect().top : 0
  const box = table.getBoundingClientRect()
  // How far the heading has gone above the top, held so it never passes the last row.
  const max = box.height - head.offsetHeight - (last?.offsetHeight ?? 0)
  const shift = Math.max(0, Math.min(top - box.top, max))
  if (shift > 0) {
    head.style.transform = `translateY(${shift}px)`
    head.style.position = "relative"
    head.style.zIndex = "3"
    // On each heading cell: a table's header group does not always paint its own fill. The divider under the headings
    // goes with them, drawn on the cells in the row's own border color: a collapsed table paints the row's border
    // where the row started, so it would stay behind.
    const fill = fillOf(head)
    const line = getComputedStyle(head.rows[0] ?? head).borderBottomColor
    head.querySelectorAll<HTMLElement>("th").forEach((th) => {
      th.style.backgroundColor = fill
      th.style.boxShadow = `inset 0 -1px 0 ${line}`
    })
    head.dataset.frozen = ""
  } else if ("frozen" in head.dataset) {
    head.style.transform = head.style.position = head.style.zIndex = ""
    head.querySelectorAll<HTMLElement>("th").forEach((th) => (th.style.backgroundColor = th.style.boxShadow = ""))
    delete head.dataset.frozen
  }
}

/**
 * Keeps every table's headings in view while a long list scrolls: once the heading row reaches the top of what scrolls,
 * it stays there until the table's last row, so users can tell which column is which anywhere in the list. Tables
 * scroll sideways in their own box, which stops CSS sticky, so the heading is moved as the page scrolls instead.
 * Mounted once, in the app frame.
 */
export function FrozenHeadings() {
  React.useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => document.querySelectorAll<HTMLTableElement>("table[data-slot=table]").forEach(freeze))
    }
    document.addEventListener("scroll", update, { capture: true, passive: true })
    window.addEventListener("resize", update)
    // Rows change with paging, filters and tabs: check again whenever the page changes.
    const observer = new MutationObserver(update)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("scroll", update, { capture: true })
      window.removeEventListener("resize", update)
      observer.disconnect()
    }
  }, [])
  return null
}

import type { FilterField } from "aperia-ds5/list"

/** The merchant's hierarchy, top down: first in a Filter's Column list, in this order (owner, 2026-12-21). */
const HIERARCHY = ["iso", "subIso", "agent"]

/**
 * A Filter's Column list, A–Z by name (owner, 2026-12-18), on every list in Titan, so a column is quick to find in a
 * long list. The hierarchy's columns (ISO, Sub-ISO, Agent) come first, top down, so the hierarchy filter is easy to see.
 * The grid, Sort and Edit View keep the grid's own order. Every `filters={{ fields }}` passes through it.
 */
export const aToZ = <Row,>(fields: FilterField<Row>[]): FilterField<Row>[] => {
  const rank = (f: FilterField<Row>) => (HIERARCHY.includes(f.id) ? HIERARCHY.indexOf(f.id) : HIERARCHY.length)
  return [...fields].sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label, "en", { sensitivity: "base" }))
}

// A detection queue's grid (owner, 2026-12-18, from the Titan MVP change requests): each row keeps its merchant and
// work status in view while the columns scroll sideways. Working a merchant from one queue's list changes it in every
// detection queue, for the alerts so far, as VisionWeb's Barometer Report does (the doc's writer, 2026-12-21).

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")
const grid = read("src/components/titan/alert-grid.tsx")

test("both grids freeze Work Status and Merchant Name at the left, only with room beside them", () => {
  assert.match(grid, /const FROZEN_AT = \[1, 3\]/, "Freeze Work Status (1st) and Merchant Name (3rd); MID slides under.")
  assert.match(grid, /box\.clientWidth >= total \+ FROZEN_ROOM/, "Freeze only while the grid keeps room beside the frozen columns, so a phone still scrolls.")
  assert.match(grid, /className=\{cn\("w-full", FROZEN\)\}/, "Freeze them on Alerted Merchants too: it is worked from the ⋯ at the far right.")
})

// Alerted Merchants is one row per merchant (owner, 2026-12-18), so working a merchant from its list is Merchant
// Details' Work Merchant, in the row's More actions menu, and it has the queue grid's status tabs.
test("both grids' rows hold Merchant Details' work actions; a VisionWeb queue's grid has none", () => {
  assert.match(grid, /columns: workable\s*\? \[\.\.\.titan, actionsColumn<Row>\(\(row\) => \(worksInTitan\(row\) \? <RowWorkMenu /, "Put a row's work actions in its More actions menu, on a detection queue's grid too (the doc's writer: work reaches every queue).")
  assert.match(read("src/components/titan/work-actions.tsx"), /aria-label=\{`More actions for \$\{name\}`\}/)
})

test("both grids have the status tabs, counted by row, after the search and filters", () => {
  assert.doesNotMatch(grid, /\{queueLevel && \(\s*<Tabs/, "Show the status tabs on Alerted Merchants too.")
  assert.match(grid, /useDataTable\(\{ columns, data: base \}\)/, "Count every status from the rows the search and filters leave, by merchant on Alerted Merchants.")
  assert.match(grid, /all: left\.length,/, "Each tab's count is the rows it would show.")
})

// Your own work is the merchants you hold (owner, 2026-12-18): Titan has no assigning, so whoever locks a merchant holds
// it. Not Last Updated by, which may come to count any update, such as a note.
test("Locked by is a column users show from Edit View, hidden by default, with its filter", () => {
  const columns = read("src/lib/columns.ts")
  assert.match(columns, /\{ id: "lockedBy", label: "Locked by",/)
  const visible = columns.slice(columns.indexOf("export const DEFAULT_VISIBLE"), columns.indexOf("]", columns.indexOf("export const DEFAULT_VISIBLE")))
  assert.doesNotMatch(visible, /"lockedBy"/, "Hide Locked by by default: the Work Status badge's tooltip names the holder.")
  assert.match(grid, /const lockHolder = \(r: Row\) => \(r\.status === "wip" && worksInTitan\(r\) \? \(r\.assignee \?\? ""\) : ""\)/)
  assert.match(grid, /\[\.\.\.MC_PARAMETER_COLUMNS, "lockedBy"\]/, "A lock is Titan's: no Locked by on a VisionWeb queue.")
})

// Every Filter's Column list in Titan is A–Z (owner, 2026-12-18), so a column is quick to find.
test("every Filter's Column list is A–Z", () => {
  const files = fs.readdirSync(path.join(import.meta.dirname, "..", "src"), { recursive: true }).filter((f) => f.endsWith(".tsx"))
  const lists = files.flatMap((f) => [...read(path.join("src", f)).matchAll(/filters=\{\{ fields[^}]*\}\}/g)].map((m) => `${f}: ${m[0]}`))
  assert.ok(lists.length >= 5, "Find every Filter.")
  for (const l of lists) assert.match(l, /filters=\{\{ fields: aToZ\(/, `Pass the fields through aToZ: ${l}`)
})

// Alerted Merchants shows the merchant's own facts (owner, 2026-12-10, from "Titan Alerted Merchant Grid Fields"): Work
// Status, Disposition and Last Updated by as its page shows them, MC Reason Code, MC Band and MC Jump. Measures against
// periods a queue's DQ Assignment sets (MC Score Δ, MC New High, Net Amount Δ %) are a queue's grid only (2026-12-11).
// A grid never filters on a value it hides, so it holds no filter-only columns.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (f) => fs.readFileSync(path.join(import.meta.dirname, "..", f), "utf8")
const columns = read("src/lib/columns.ts")
const grid = read("src/components/titan/alert-grid.tsx")
const lineOf = (id) => columns.split("\n").find((l) => l.includes(`{ id: "${id}"`)) ?? ""

test("the merchant's facts are columns on Alerted Merchants", () => {
  for (const id of ["workStatus", "disposition", "assignee", "mcBand", "jump"])
    assert.doesNotMatch(lineOf(id), /scopes: \["queue"\]/, `Let ${id} show on Alerted Merchants: it is the merchant's, the same in every queue.`)
  // MC Reason Code is the merchant's too, so both grids show it (owner, 2026-12-11).
  assert.match(lineOf("reasonCode"), /label: "MC Reason Code"/)
  assert.doesNotMatch(lineOf("reasonCode"), /scopes:/, "Show MC Reason Code on both grids: it came with the merchant's latest score, not a queue's.")
})

test("measures against a queue's periods are a queue's grid only, with no filter-only columns", () => {
  for (const id of ["scoreDelta", "newHigh", "volScore"])
    assert.match(lineOf(id), /scopes: \["queue"\]/, `Keep ${id} on a queue's grid only: it compares against periods the queue's DQ Assignment sets.`)
  assert.doesNotMatch(grid, /FILTER_ONLY/, "Hold no filter-only columns: a grid never filters on a value it hides.")
})

test("a merchant row's work is the merchant's, as its page shows it, not its latest alert's", () => {
  assert.match(grid, /byMerchant\(rows, merchantWork\)/, "Give Alerted Merchants' rows the merchant's work from merchantWork.")
})

// The doc's change requests (owner, 2026-12-18): a heading like "MC Band · P#C1" is hard to scan, so headings drop the
// code on every grid, with no help mark; Edit View's column list keeps it.
test("a measure's heading has no parameter code, on every grid", () => {
  assert.match(grid, /header: col\.header \?\? col\.label,/)
  assert.doesNotMatch(read("src/lib/columns.ts"), /header: "[^"]*P#C/, "Head a measure by its label alone, such as MC Band.")
  assert.match(lineOf("mcBand"), /label: "MC Band",.*code: "P#C1"/, "Keep the code for Edit View's list.")
})

// From the sheet's rows (owner, 2026-12-10): History is Alerts 90 Days, a plain count; P#C11's column is its volume %
// alone; MCC reads its code and description; Alerted Merchants opens with MC Score highest first.
test("Alerts 90 Days, Net Amount Δ % and MCC read as the sheet names them", () => {
  assert.match(lineOf("history"), /label: "Alerts 90 Days"/, 'Name the 90-day count "Alerts 90 Days": it counts alerts, not violations.')
  assert.doesNotMatch(grid, /in 90d/, "Show Alerts 90 Days as a plain count.")
  assert.match(lineOf("volScore"), /label: "Net Amount Δ %", code: "P#C11"/)
  const volCell = grid.slice(grid.indexOf('case "volScore":\n      return ('), grid.indexOf('case "netAmount":\n      return <Amount'))
  assert.match(volCell, /<Signed value=\{m\.volumePct\} suffix="%" \/>/, "Show P#C11's volume % alone: its score half is P#C2.")
  assert.doesNotMatch(volCell, /<Signed value=\{m\.scoreDelta\}/, "Show P#C11's volume % alone: its score half is P#C2.")
  assert.match(grid, /const mccText = \(m: Merchant\) => `\$\{m\.mcc\} \$\{m\.mccDescription\}`/, "Show an MCC with its description.")
})

test("Alerted Merchants opens with MC Score highest first", () => {
  assert.match(grid, /\.sort\(\(x, y\) => y\.merchant\.mcScore - x\.merchant\.mcScore\)/, "Order Alerted Merchants by MC Score, highest first.")
})

// MC Reason Codes as Mastercard sent them on 11/09/2026 (wiki: Titan / MC Reason Codes): 63 Fraud Codes in three
// merchant groups and 15 Genuine Codes, each a merchant group with a pattern. Alerted Merchants reads the pattern, then
// the code as a link to Mastercard's full description, and filters by pattern.
test("every MC Reason Code Mastercard sent has its description", () => {
  const data = read("src/lib/data.ts")
  const list = data.slice(data.indexOf("const MC_DESCRIPTIONS"), data.indexOf("\n}\n", data.indexOf("const MC_DESCRIPTIONS")))
  const codes = [...list.matchAll(/^  (A\d{3}):/gm)].map((m) => m[1])
  assert.equal(codes.length, 78, "Keep all 78 codes: 63 Fraud Codes and 15 Genuine Codes.")
  for (const g of [0, 1, 2]) for (let i = 1; i <= 21; i++) assert.ok(codes.includes(`A${String(g * 100 + i).padStart(3, "0")}`))
  for (let i = 801; i <= 815; i++) assert.ok(codes.includes(`A${i}`))
})

test("Alerted Merchants reads a reason code's pattern, then the code, and filters by pattern", () => {
  assert.match(grid, /<ReasonPattern code=\{latestReasonCode\(m\)\} \/>/)
  assert.match(grid, /options: choices\(\[\.\.\.FRAUD_PATTERNS, \.\.\.GENUINE_PATTERNS\]\)/, "Filter MC Reason Code by pattern.")
})

test("a reason code opens its description from the outline button every in-place cell uses, not a link", () => {
  const rc = read("src/components/titan/reason-code.tsx")
  const pattern = rc.slice(rc.indexOf("export function ReasonPattern"))
  assert.match(pattern, /<Button variant="outline" size="sm"/, "Open the description from an outline button, as Queues and Parameters do.")
  assert.doesNotMatch(pattern, /variant="link"/, "Do not draw the code as a link.")
})

test("every count-button column is left-aligned: Queues as Parameters and Disposition", () => {
  for (const id of ["queueName", "parameters", "disposition"])
    assert.doesNotMatch(lineOf(id), /align: "right"/, `Left-align ${id}: it is a count button, not a figure.`)
})

test("the merchant's transactions read a reason code as Alerted Merchants does", () => {
  const detail = read("src/app/(shell)/merchants/[mid]/merchant-detail.tsx")
  // Visa, Discover and Amex transactions have no Mastercard reason code (the doc's change requests): theirs read —.
  assert.match(detail, /cell: \(\{ row \}\) => \(row\.original\.reasonCode \? <ReasonPattern code=\{row\.original\.reasonCode\} \/> : <Dash \/>\)/, "Show transactions' reason codes with ReasonPattern, and — on a transaction with none.")
  assert.doesNotMatch(read("src/components/titan/reason-code.tsx"), /export function ReasonCode\b/, "Keep one way to show a reason code.")
})

// Partial History (owner, 2026-12-11): on a queue's grid only, Yes or No, Yes with the help mark every extra
// information uses, its tooltip giving each short period's days covered.
test("Partial History is a queue's column, Yes with a help mark or No", () => {
  assert.match(lineOf("partialHistory"), /label: "Partial History".*scopes: \["queue"\]/)
  assert.match(grid, /if \(!short\.length\) return "No"/)
  assert.match(grid, /<HelpMark label=\{`Partial History, \$\{merchant\.name\}`\} title="Days Covered">/)
  assert.match(grid, /options: choices\(\["Yes", "No"\]\)/, "Filter Partial History Yes or No.")
})

// The sheet's hovers (owner, 2026-12-11): each of the four values has a help mark on its right listing what it rests on,
// as Partial History's does.
test("MC Score Δ, MC Jump, MC New High and Net Amount Δ % each have a help mark on the value's right", () => {
  for (const [id, fn] of [["scoreDelta", "scoreDeltaBreakdown"], ["newHigh", "newHighBreakdown"], ["jump", "jumpBreakdown"], ["volScore", "netAmountDeltaBreakdown"]]) {
    const start = grid.indexOf(`case "${id}":\n      return (`)
    assert.ok(start > 0, `Render ${id} with its breakdown.`)
    assert.match(grid.slice(start, start + 400), new RegExp(`<WithBreakdown[^>]*lines=\\{[^}]*${fn}\\(`), `List ${id}'s breakdown in its help mark.`)
  }
  const mark = grid.slice(grid.indexOf("function WithBreakdown"), grid.indexOf("function Cell("))
  assert.ok(mark.indexOf("{children}") < mark.indexOf("<HelpMark"), "Put the help mark on the value's right.")
})

// A case's page names the merchant it belongs to, as a link back to that merchant, so a case opened on its own page
// or from a shared link still says whose it is. Read from the source, so it runs without the app.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const src = fs.readFileSync(path.join(ROOT, "src/components/titan/case-pane.tsx"), "utf8")

/** The text of useCaseProperties' list, the facts a case's page header and its sheet both show. */
function properties(code) {
  const start = code.indexOf("export function useCaseProperties(")
  return start < 0 ? "" : code.slice(start, code.indexOf("\n}\n", start))
}

test("the case's page header lists its Merchant first, linked to the merchant's page", () => {
  const props = properties(src)
  assert.ok(props, "List the case's facts in useCaseProperties (src/components/titan/case-pane.tsx)")
  const first = props.match(/\[\s*"([^"]+)"/)?.[1]
  assert.equal(first, "Merchant",
    'List "Merchant" as the case\'s first property in useCaseProperties (src/components/titan/case-pane.tsx), so users see whose case it is')
  assert.match(props, /href=\{merchantHref\(merchant\.mid, queueId\)\}/,
    "Link the Merchant property to merchantHref(merchant.mid, queueId) in a RecordLink, so users go back to the merchant under the queue they came from")
})

// The sheet mirrors the page: the page header's facts lead it, then the same cards (owner, 2026-12-04). The facts had
// been folded into the sheet's Details card, so the two showed them in different places.
// A case's Outcome is one of its facts, beside its Status, not a detail (owner, 2026-12-04).
test("a case's Outcome is one of its facts, right after its Status", () => {
  const props = properties(src)
  const labels = [...props.matchAll(/^\s*\[\s*"([^"]+)"/gm)].map((m) => m[1])
  assert.equal(labels[labels.indexOf("Status") + 1], "Outcome",
    'List "Outcome" right after "Status" in useCaseProperties (src/components/titan/case-pane.tsx), not in CaseDetailsCard')
})

test("a case's sheet shows its page header's facts, from the one list, and Details holds no fact twice", () => {
  const sheet = fs.readFileSync(path.join(ROOT, "src/components/titan/case-sheet.tsx"), "utf8")
  assert.match(src, /<PageHeader[\s\S]*?properties=\{properties\}/,
    "Give CaseView's PageHeader properties={properties}, from useCaseProperties, so the sheet shows the same facts")
  assert.match(sheet, /useCaseProperties\(mid, c\)[\s\S]*?<PageProperty\b/,
    "Show the case's facts at the top of its sheet as PageProperty items from useCaseProperties(mid, c), as its page header shows them")
  const details = src.slice(src.indexOf("export function CaseDetailsCard("), src.indexOf("\n}\n", src.indexOf("export function CaseDetailsCard(")))
  for (const label of ["Case ID", "Status", "Outcome", "Priority", "Assigned To", "Follow-up"])
    assert.doesNotMatch(details, new RegExp(`label="${label}"`),
      `Leave "${label}" out of CaseDetailsCard: it is one of the case's facts, shown above the cards on its page and in its sheet`)
})

// Who opened a case and when are its history, not a fact to act on: they sit last in Details, beside Last Updated, not in
// the page header (owner, 2026-12-04).
test("a case's Opened By and Opened On sit in its Details, before Last Updated, not among its facts", () => {
  const props = properties(src)
  for (const label of ["Opened By", "Opened On"])
    assert.doesNotMatch(props, new RegExp(`"${label}"`),
      `Leave "${label}" out of useCaseProperties: put it in CaseDetailsCard, before Last Updated, with the case's history`)
  const details = src.slice(src.indexOf("export function CaseDetailsCard("), src.indexOf("\n}\n", src.indexOf("export function CaseDetailsCard(")))
  const order = ["Opened By", "Opened On", "Last Updated"].map((l) => details.indexOf(`label="${l}"`))
  assert.ok(order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2],
    "List Opened By, Opened On, then Last Updated as the last rows of CaseDetailsCard, so a case's history reads in order")
})

// In the sheet, a wrapping row of facts left Follow-up alone on a second line (owner, 2026-12-04): the sheet lays them out
// in even columns instead.
test("a case's sheet lays its facts out in even columns, so none sits alone on a line", () => {
  const sheet = fs.readFileSync(path.join(ROOT, "src/components/titan/case-sheet.tsx"), "utf8")
  const dl = sheet.match(/<dl className="([^"]*)"/)?.[1] ?? ""
  assert.match(dl, /(^|\s)grid-cols-2(\s|$)/, "Lay the sheet's facts out in a grid of 2 columns on a phone")
  assert.match(dl, /(^|\s)sm:grid-cols-3(\s|$)/, "Lay the sheet's facts out in 3 columns from sm, so they line up in columns")
  assert.doesNotMatch(dl, /sm:flex/, "Do not let the sheet's facts wrap as a row: in the narrow sheet the last one sat alone on its line")
})

test("a case shows the same cards in its sheet as in its pane", () => {
  const sheet = fs.readFileSync(path.join(ROOT, "src/components/titan/case-sheet.tsx"), "utf8")
  for (const card of ["CaseDetailsCard", "CaseCommentsCard", "CaseActivityLogCard"])
    assert.match(sheet, new RegExp(`<${card}\\b`),
      `Show the case's ${card} in its sheet, the card its pane shows (Card: a group keeps its card wherever it shows), not a layout of the sheet's own`)
  assert.doesNotMatch(sheet, /<(DetailSection|TabsList|FieldSet)\b/,
    "Build no section of the case in case-sheet.tsx: use the cards from case-pane.tsx, so the sheet and the pane cannot drift apart")
})

test("a case's Details lead its one column, and sit beside its Comments from the large width", () => {
  const pane = fs.readFileSync(path.join(ROOT, "src/components/titan/case-pane.tsx"), "utf8")
  const details = pane.match(/<CaseDetailsCard c=\{c\} className="([^"]*)"/)?.[1] ?? ""
  assert.match(details, /(^|\s)order-first(\s|$)/,
    "Give the case's CaseDetailsCard order-first, so on a phone and in the narrow pane its Details come before its Comments")
  assert.match(details, /@min-page-lg:order-none/,
    "Give the case's CaseDetailsCard @min-page-lg:order-none, so from the large width it keeps its place in the side column")
  // The side column holding Details: dissolved below the large width, so Details can move ahead of the main column.
  const column = pane.match(/<div className="([^"]*)">\s*<CaseDetailsCard c=\{c\} className=/)?.[1] ?? ""
  assert.match(column, /(^|\s)contents(\s|$)/,
    "Make the column around the case's Details display: contents below the large width, or order-first cannot move Details above Comments")
  assert.match(column, /@min-page-lg:grid/, "Make the column around the case's Details a grid from the large width, beside the Comments")
  assert.match(column, /@min-page-lg:col-span-3/, "Keep the column around the case's Details 3 of 12 wide from the large width")
})

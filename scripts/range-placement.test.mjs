// Parameter Violation History's period scopes the list, it does not filter it (owner, 2026-12-07, with aperia-ds5): in
// the toolbar beside Filter it read as a filter. Since the Violated Parameters tab went (2026-12-18), it sits in the
// card's header beside its title.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")

test("the range is not in Alert History's toolbar", () => {
  const src = read("src/components/titan/alert-activity.tsx")
  assert.doesNotMatch(src, /controls=\{<RangeSelect/,
    "Do not pass RangeSelect to the grid's toolbar: a range scopes the list, so it goes at the end of the tabs row that heads it.")
  assert.doesNotMatch(src, /<DataTableToolbar[^>]*>\s*\{/,
    "Keep the alerts grid's DataTableToolbar free of the app's own controls; a scope control goes on the row that heads the list.")
})

test("the period sits in the Parameter Violation History card's header", () => {
  const src = read("src/app/(shell)/merchants/[mid]/merchant-detail.tsx")
  assert.match(src, /<CardTitle>Parameter Violation History<\/CardTitle>\s*<CardAction[^>]*>\s*<PeriodSelect value=\{period\} onChange=\{setPeriod\} \/>/,
    "Put <PeriodSelect value={period} onChange={setPeriod} /> in the card's CardAction, beside its title: a period scopes the list, so it heads it, never in a toolbar.")
  assert.match(src, /<ViolationHistory key=\{period\} merchant=\{merchant\} period=\{period\} \/>/,
    "Pass the card's period to ViolationHistory, keyed by it so a new period starts on page 1.")
})

test("Parameter Violation History opens on one day", () => {
  const src = read("src/app/(shell)/merchants/[mid]/merchant-detail.tsx")
  assert.match(src, /React\.useState<Period>\("1"\)/, 'Open the period on "1": the Report Date only (the doc\'s change requests).')
})

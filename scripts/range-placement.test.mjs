// Alert History's range scopes the list, it does not filter it (owner, 2026-12-07, with aperia-ds5): in the toolbar
// beside Filter it read as a filter. It sits at the end of the Alerts card's tabs row while History is open, and takes a
// full-width row under the tabs below md.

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

test("the range sits at the end of the Alerts card's tabs row, with History only", () => {
  const src = read("src/app/merchants/[mid]/merchant-detail.tsx")
  assert.match(src, /<\/Tabs>\s*\{tab === "history" && <RangeSelect value=\{range\} onChange=\{setRange\} className="max-md:w-full" \/>\}/,
    'Render {tab === "history" && <RangeSelect … className="max-md:w-full" />} right after the Alerts card\'s Tabs, so the range shows with History only, full width on a phone.')
  assert.match(src, /<AlertHistory merchant=\{merchant\} range=\{range\} \/>/,
    "Pass the card's range to AlertHistory, so the tabs row's range scopes its list.")
})

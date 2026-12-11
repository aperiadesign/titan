// Titan has no split view (owner, 2026-12-11): a case opens on its own page, as aperia-ds5 0.5.0-beta.2 has records do,
// not in a pane beside its merchant.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (f) => fs.readFileSync(path.join(import.meta.dirname, "..", f), "utf8")

test("Main Content holds one pane, and a case opens on its own page", () => {
  const panes = read("src/components/titan/app-panes.tsx")
  assert.doesNotMatch(panes, /CasePane|PaneResizer/, "Render only the page in Main Content: Titan has no split view.")
  assert.ok(!fs.existsSync(path.join(import.meta.dirname, "..", "src/components/titan/case-pane-address.tsx")), "Keep no ?case= pane address.")
  assert.match(read("src/components/titan/case-sheet.tsx"), /<Link href=\{caseHref\(mid, c\.id, queueId\)\}>Open Case Page<\/Link>/)
})

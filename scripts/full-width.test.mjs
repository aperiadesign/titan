// Every Titan page fills the pane, not aperia-ds5's centered 1440px column (owner, 2026-12-10): its grids have many
// columns, and on a wide screen they should use the room rather than scroll inside a capped column.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

test("the page frame puts FullWidth in every page", () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, "..", "src/components/titan/app-frame.tsx"), "utf8")
  assert.match(src, /<AppPaneContent key=\{pathname\}>\s*<FullWidth \/>/, "Render <FullWidth /> first in AppFrame's AppPaneContent.")
})

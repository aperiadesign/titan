// Titan's sheet inside a pane (PaneSheet) draws its own ×, as aperia-ds5's sheet cannot open in a pane yet. Its place
// must stay aperia-ds5's, or it sits off the title's line.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dist = new URL("../node_modules/aperia-ds5/dist/", import.meta.url)
const ds5 = readdirSync(dist).filter((f) => f.endsWith(".js")).map((f) => readFileSync(new URL(f, dist), "utf8")).join("\n")
const pane = readFileSync(new URL("../src/components/titan/pane-window.tsx", import.meta.url), "utf8")

test("the pane sheet's × sits where aperia-ds5's sheet puts it", () => {
  const theirs = ds5.match(/"sheet-close",\s*asChild: true[\s\S]{0,300}?className: "([^"]+)"/)?.[1]
  assert.ok(theirs, "aperia-ds5's sheet close button was not found: update this test to where it now sets its place")
  const ours = pane.match(/className="([^"]+)" aria-label="Close"/)?.[1]
  assert.equal(ours, theirs,
    `Give PaneSheet's × aperia-ds5's sheet classes ("${theirs}"), so it lines up with the title and the header's actions`)
})

// The side pane's width (src/lib/pane-width.ts): users resize it, but never past what leaves the page usable.

import { test } from "node:test"
import assert from "node:assert/strict"

import { PANE, clampPaneWidth, nudgePaneWidth, parsePaneWidth } from "../src/lib/pane-width.ts"

const TOTAL = 1160 // Main Content beside the sidebar, at 1440px

test("a dragged width stays between the pane's least width and the page's", () => {
  assert.equal(clampPaneWidth(100, TOTAL), PANE.min, "Keep the side pane at least PANE.min wide")
  assert.equal(clampPaneWidth(5000, TOTAL), TOTAL - PANE.pageMin - PANE.gap, "Leave the page at least PANE.pageMin wide")
  assert.equal(clampPaneWidth(600, TOTAL), 600)
})

test("the arrow keys move the pane's edge, as the pointer does", () => {
  assert.equal(nudgePaneWidth(500, "ArrowLeft", TOTAL), 500 + PANE.step, "← moves the edge left: the pane widens")
  assert.equal(nudgePaneWidth(500, "ArrowRight", TOTAL), 500 - PANE.step, "→ moves the edge right: the pane narrows")
  assert.equal(nudgePaneWidth(500, "Home", TOTAL), PANE.min)
  assert.equal(nudgePaneWidth(500, "End", TOTAL), TOTAL - PANE.pageMin - PANE.gap)
  assert.equal(nudgePaneWidth(500, "Tab", TOTAL), null, "Leave every other key alone, so Tab still moves focus")
})

test("a double-click's even split is kept as even, not as px", () => {
  assert.equal(parsePaneWidth("half"), "half",
    "Store the even split as \"half\" (parsePaneWidth), so it stays even when the window resizes")
  assert.equal(parsePaneWidth("540"), 540)
  assert.equal(parsePaneWidth(null), null)
  assert.equal(parsePaneWidth("nonsense"), null, "Open at the pane's share when storage holds anything else")
})

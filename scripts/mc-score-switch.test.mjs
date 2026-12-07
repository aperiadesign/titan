// The MC Score card's Chart/Grid switch stands alone at the end of the card's title row (owner, 2026-12-07): with the
// default variant it read as loose text with a floating fill. ds5 Toggle Group: a group that stands alone is `outline`,
// and one choice reads as one control with its options joined (`spacing={0}`).

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const src = fs.readFileSync(path.join(import.meta.dirname, "..", "src/components/titan/mc-score-card.tsx"), "utf8")

test("the Chart/Grid switch is outlined and joined, in the card's title row", () => {
  const action = src.slice(src.indexOf("<CardAction>"), src.indexOf("</CardAction>"))
  assert.ok(action, "Keep the Chart/Grid switch in the MC Score card's CardAction, the end of the title row that heads the card's body.")
  assert.match(action, /<ToggleGroup variant="outline" spacing=\{0\}/,
    'Give the Chart/Grid ToggleGroup variant="outline" spacing={0}: alone in a card header it needs its outline to look pressable, and joined options read as one choice.')
})

// A card whose tabs hold its parts names them in the tabs' order: "Cases and Transactions" over Transaction History,
// then Cases, read backwards (owner, 2026-12-04).

import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith(".tsx") ? [join(dir, f)] : []))

// A card's title and the tab labels under it, up to the card's end.
function cardsWithTabs(source) {
  const out = []
  for (const m of source.matchAll(/<CardTitle>([^<]+)<\/CardTitle>([\s\S]*?)<\/Card>/g)) {
    const tabs = [...m[2].matchAll(/<TabsTrigger[^>]*>([^<]+)<\/TabsTrigger>/g)].map((t) => t[1].trim())
    if (tabs.length > 1) out.push({ title: m[1].trim(), tabs })
  }
  return out
}

// Where each tab's main word (its last, as "Transaction History" is about Transactions) shows in the title.
const at = (title, tab) => {
  const words = tab.toLowerCase().split(/\s+/)
  return Math.min(...words.map((w) => title.toLowerCase().indexOf(w.replace(/s$/, ""))).filter((i) => i >= 0))
}

test("finds the cards it checks", () => {
  const source = readFileSync("src/app/(shell)/merchants/[mid]/merchant-detail.tsx", "utf8")
  assert.ok(cardsWithTabs(source).some((c) => c.tabs.includes("Cases")))
})

test("a card's title names its tabs in their order", () => {
  for (const file of files("src")) {
    for (const { title, tabs } of cardsWithTabs(readFileSync(file, "utf8"))) {
      const places = tabs.map((t) => at(title, t))
      if (places.some((p) => !Number.isFinite(p))) continue
      assert.deepEqual(places, [...places].sort((a, b) => a - b),
        `${file}: name the tabs in "${title}" in their order (${tabs.join(", ")}), or reorder the tabs to match it`)
    }
  }
})

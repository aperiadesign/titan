// A note, a case comment and an Activity Log entry share one pattern, AuthorItem (owner, 2026-12-07):
// - a small avatar (sm, 24px) on the title's line, System's gear the same size. It was lg (40px), then the default
//   (32px) centred on the name and time: both read too large (owner, 2026-12-04 and 2026-12-07);
// - the title with its time right under it, no gap between their lines (owner, 2026-12-04);
// - a slot for the entry's actions at the end of the title's row, for every list;
// - the body indented to the title's edge, never boxed.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.join(import.meta.dirname, "..")
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8")
const RECIPE = "src/components/titan/author-item.tsx"
const item = read(RECIPE)

test("a note, a case comment and an Activity Log entry are each an AuthorItem", () => {
  const notes = read("src/components/titan/merchant-notes.tsx")
  const cases = read("src/components/titan/merchant-cases.tsx")
  for (const [where, src, fn] of [
    ["A note", notes, "function NoteItem("],
    ["An Activity Log entry", notes, "function ActivityItem("],
    ["A case comment", cases, "function CaseCommentList("],
  ]) {
    const start = src.indexOf(fn)
    assert.ok(start >= 0, `${fn} was not found`)
    const body = src.slice(start, src.indexOf("\n}\n", start))
    assert.match(body, /<AuthorItem\b/, `${where}: render it as an AuthorItem (${RECIPE}), so the three lists share one pattern.`)
    assert.doesNotMatch(body, /<(Item|ItemMedia|Avatar)\b/,
      `${where}: build no Item or Avatar of its own; pass author, title, time, actions and the body to AuthorItem.`)
  }
})

test("an AuthorItem's avatar is small and sits on the title's line, and System's gear is as large", () => {
  assert.match(item, /<Avatar size="sm"/, `Give AuthorItem's avatar size="sm" (24px) in ${RECIPE}.`)
  const media = item.match(/<ItemMedia className="([^"]*)"/)?.[1] ?? ""
  assert.doesNotMatch(media, /(^|\s)self-center(\s|$)/, "Do not centre AuthorItem's avatar on the title and time: keep it on the title's line.")
  assert.match(media, /group-has-data-\[slot=item-description\]\/item:-translate-y-0\.5/,
    "Give AuthorItem's ItemMedia group-has-data-[slot=item-description]/item:-translate-y-0.5, so the 24px avatar centres on the title's line instead of ds5's 2px drop.")
  assert.match(item, /bg-muted text-muted-foreground flex size-6 /,
    "Make System's gear circle size-6, the small avatar's 24px, so every entry's title starts on one edge.")
})

test("an AuthorItem's time sits right under its title, with the actions at the end of that row", () => {
  assert.match(item, /<div className="flex items-start gap-2">\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<div className="flex min-w-0 flex-1 flex-col">\s*\{title\}\s*<ItemDescription>\{time\}<\/ItemDescription>\s*<\/div>\s*(\{\/\*[\s\S]*?\*\/\}\s*)?\{actions && <ItemActions className="-mt-1">\{actions\}<\/ItemActions>\}\s*<\/div>/,
    "In AuthorItem, put the title and its time in one <div className=\"flex min-w-0 flex-1 flex-col\"> (no gap between them), and the actions in an ItemActions className=\"-mt-1\" right after it, in one row (lifted so a 28px button centres on the title's line), so the title stops short of them.")
})

test("an AuthorItem's body is indented to the title's edge, not boxed", () => {
  assert.match(item, /<ItemContent className="gap-2">[\s\S]*?\{children\}\s*<\/ItemContent>/,
    "Put AuthorItem's body ({children}) inside its ItemContent, after the title's row, so it starts at the title's edge.")
  assert.doesNotMatch(item, /<Item\b[^>]*variant=/, "Give AuthorItem no outline or muted variant: the card already holds the list.")
  const notes = read("src/components/titan/merchant-notes.tsx")
  const cases = read("src/components/titan/merchant-cases.tsx")
  for (const src of [notes, cases]) {
    const bodies = [...src.matchAll(/<AuthorItem[\s\S]*?<\/AuthorItem>/g)].map((m) => m[0])
    for (const b of bodies)
      assert.doesNotMatch(b, /\b(border|rounded-(md|lg|xl)|bg-muted)\b/,
        "Do not box an AuthorItem's body with a border, a corner or a fill: indented under the title, it keeps the width for long text.")
  }
})

// One way to separate entries in every list: a divider (owner, 2026-12-07). The Activity Log had a line joining its
// avatars, built by hand with a measured offset, so the Notes and Activity Log tabs of one card looked different.
test("notes, comments and Activity Log entries sit in an AuthorList, a divider between each, and no line joins them", () => {
  assert.match(item, /export function AuthorList[\s\S]*?<ItemGroup>[\s\S]*?\{i > 0 && <ItemSeparator \/>\}/,
    `Build AuthorList in ${RECIPE} as an ItemGroup with an ItemSeparator between entries.`)
  assert.doesNotMatch(item, /orientation="vertical"/,
    "Draw no line joining an AuthorItem's avatar to the next one's: entries are separated by AuthorList's dividers.")
  for (const [file, what] of [
    ["src/components/titan/merchant-notes.tsx", "the merchant's notes and Activity Log"],
    ["src/components/titan/merchant-cases.tsx", "a case's comments"],
    ["src/components/titan/case-pane.tsx", "a case's Activity Log"],
  ]) {
    const src = read(file)
    assert.match(src, /<AuthorList\b/, `List ${what} in an AuthorList (${file}), so they are separated as every list is.`)
    assert.doesNotMatch(src, /<ItemGroup\b/, `Do not build ${what}'s list from ItemGroup in ${file}: use AuthorList, with its dividers.`)
  }
})

// In a wide card the action sat far from the name, and a long comment ran 150 characters a line (owner, 2026-12-07).
test("an AuthorItem is at most a reading width wide", () => {
  assert.match(item, /<Item className="max-w-3xl">/,
    "Give AuthorItem's Item className=\"max-w-3xl\" (768px, about 90 characters a line), so its action stays near the text in a wide card.")
})

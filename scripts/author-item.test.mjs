// A note, a case comment and an Activity Log entry share one pattern, AuthorItem (owner, 2026-12-07):
// - a small avatar (sm, 24px) on the title's line, System's gear the same size. It was lg (40px), then the default
//   (32px) centred on the name and time: both read too large (owner, 2026-12-04 and 2026-12-07);
// - the title with its time right under it, no gap between their lines (owner, 2026-12-04);
// - where it was written (VisionWeb, Aperia Risk) after the time as plain text, not a badge;
// - a slot for the entry's actions at the end of the title's row, for every list;
// - the body indented to the title's edge, never boxed;
// - a line joining the entries' avatars, in every list.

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
  assert.match(item, /<div className="flex items-start gap-2">\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<div className="flex min-w-0 flex-1 flex-col">\s*\{title\}\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<ItemDescription\b[\s\S]*?<\/ItemDescription>\s*<\/div>\s*(\{\/\*[\s\S]*?\*\/\}\s*)?\{actions && <ItemActions className="-mt-1">\{actions\}<\/ItemActions>\}\s*<\/div>/,
    "In AuthorItem, put the title and its ItemDescription (the time) in one <div className=\"flex min-w-0 flex-1 flex-col\"> (no gap between them), and the actions in an ItemActions className=\"-mt-1\" right after it, in one row, so the title stops short of them.")
})

// Where an entry was written is a detail of it, as its time is, so it follows the time; a Badge is a record's state, and
// a row of badges made the Activity Log busy (owner, 2026-12-07). Wrapped, "time · source" broke at a random place with
// a "·" leading the next line, so a narrow entry stacks them instead.
test("an entry's source follows its time as plain text, and stacks under it in a narrow entry", () => {
  const desc = item.match(/<ItemDescription\b[\s\S]*?<\/ItemDescription>/)?.[0] ?? ""
  assert.match(desc, /\{time\}[\s\S]*?\{source\}/, "Show AuthorItem's source after its time, in its ItemDescription.")
  assert.match(item, /<Item className=\{cn\("@container\/entry/, "Make AuthorItem's Item a container named entry, so its time line can follow its own width.")
  assert.match(desc, /<span className="block whitespace-nowrap @min-\[20rem\]\/entry:inline">\{time\}<\/span>/,
    "Keep the time whole on its own line in a narrow entry, and inline from 20rem: <span className=\"block whitespace-nowrap @min-[20rem]/entry:inline\">.")
  assert.match(desc, /<span className="hidden @min-\[20rem\]\/entry:inline"> · <\/span>/,
    "Show the \" · \" before the source only from 20rem, so a stacked source never starts with a dot.")
  const notes = read("src/components/titan/merchant-notes.tsx")
  assert.doesNotMatch(notes, /<Badge\b[^>]*>\s*\{(note|entry)\.source/,
    "Do not show a note's or an activity entry's source as a Badge: pass it to AuthorItem's source, after the time.")
  assert.match(notes, /source=\{note\.source/, "Pass a note's source to AuthorItem's source.")
  assert.match(notes, /source=\{entry\.source/, "Pass an activity entry's source to AuthorItem's source.")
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

// Every list joins its entries' avatars with a line (owner, 2026-12-07: dividers were tried for notes and comments, and
// the line kept for all three, so both tabs of the merchant's card look alike).
test("notes, comments and Activity Log entries sit in an AuthorList, a line joining their avatars", () => {
  assert.match(item, /export function AuthorList[\s\S]*?<ItemGroup className=\{cn\("gap-4", className\)\}>[\s\S]*?<LineContext\.Provider[^>]*value=\{i < items\.length - 1\}/,
    `Build AuthorList in ${RECIPE} as an ItemGroup with 16px between entries, each but the last drawing its line.`)
  const notes = read("src/components/titan/merchant-notes.tsx")
  assert.equal((notes.match(/<AuthorList className="pb-4"/g) ?? []).length, 2,
    "Give both of the merchant card's AuthorLists (Notes and Activity Log) className=\"pb-4\": 16px under the last entry, as in Figma (owner, 2026-12-09).")
  assert.doesNotMatch(item, /<ItemSeparator\b/, "Put no divider between AuthorList's entries: the line joining their avatars separates them.")
  assert.match(item, /\{line && <Separator orientation="vertical"/, "Draw the line under an AuthorItem's avatar when another entry follows.")
  for (const [file, what] of [
    ["src/components/titan/merchant-notes.tsx", "the merchant's notes and Activity Log"],
    ["src/components/titan/merchant-cases.tsx", "a case's comments"],
    ["src/components/titan/case-page.tsx", "a case's Activity Log"],
  ]) {
    const src = read(file)
    assert.match(src, /<AuthorList\b/, `List ${what} in an AuthorList (${file}).`)
    assert.doesNotMatch(src, /<ItemGroup\b/, `Do not build ${what}'s list from ItemGroup in ${file}: use AuthorList.`)
  }
})

// In a wide card the action sat far from the name, and a long comment ran 150 characters a line (owner, 2026-12-07).
test("an AuthorItem is at most a reading width wide", () => {
  assert.match(item, /<Item className=\{cn\("[^"]*\bmax-w-3xl\b/,
    "Give AuthorItem's Item the class max-w-3xl (768px, about 90 characters a line), so its action stays near the text in a wide card.")
})

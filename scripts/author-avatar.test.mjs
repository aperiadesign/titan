// How a comment, a note and an Activity Log entry lead: their avatar takes one size, ds5's default (32px), with System's gear the
// same size, so every list's names start on one edge. They were lg (40px), too large beside two lines (owner, 2026-12-04).

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.join(import.meta.dirname, "..")
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8")
const avatarOf = (src, who) => src.match(new RegExp(`<Avatar([^>]*)colors=\\{avatarColors\\(${who}\\)\\}`))?.[1]

test("a comment's, a note's and an activity entry's avatar take ds5's default size", () => {
  const notes = read("src/components/titan/merchant-notes.tsx")
  const cases = read("src/components/titan/merchant-cases.tsx")
  for (const [where, attrs] of [
    ["a note", avatarOf(notes, "note\\.author")],
    ["an Activity Log entry", avatarOf(notes, "entry\\.actor")],
    ["a case comment", avatarOf(cases, "m\\.author")],
  ]) {
    assert.ok(attrs !== undefined, `${where}'s avatar was not found`)
    assert.doesNotMatch(attrs, /size=/, `Give ${where}'s avatar no size, so it takes ds5's default (32px) like the other lists.`)
  }
})

test("System's gear in the Activity Log is as large as an avatar", () => {
  assert.match(read("src/components/titan/merchant-notes.tsx"), /bg-muted text-muted-foreground flex size-8 /,
    "Make System's gear circle size-8, the default avatar's 32px, so every entry's title starts on one edge.")
})

// The name and the time under it sit close, with no gap between their lines (owner, 2026-12-04): ItemContent's own
// 4px gap made them read as two separate lines.
test("a comment's, a note's and an activity entry's time sits right under its name", () => {
  const notes = read("src/components/titan/merchant-notes.tsx")
  const cases = read("src/components/titan/merchant-cases.tsx")
  const fix = "Give the ItemContent that holds the name and the time className=\"gap-0\", or, when more follows the time (as in the Activity Log), put the ItemTitle and ItemDescription in one <div className=\"flex flex-col\">."
  assert.match(notes, /<ItemContent className="gap-0">\s*<ItemTitle>\{note\.author\}<\/ItemTitle>\s*<ItemDescription>\{note\.dateTime\}/, `A note: ${fix}`)
  assert.match(cases, /<ItemContent className="gap-0">\s*<ItemTitle>\{m\.author\}<\/ItemTitle>\s*<ItemDescription>\{m\.dateTime\}/, `A case comment: ${fix}`)
  assert.match(notes, /<div className="flex flex-col">\s*(\{\/\*[\s\S]*?\*\/\}\s*)?<ItemTitle className="block font-normal">[\s\S]*?<\/ItemTitle>\s*<ItemDescription>\{entry\.dateTime\}<\/ItemDescription>\s*<\/div>/, `An Activity Log entry: ${fix}`)
})

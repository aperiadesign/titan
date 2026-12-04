// A record's details stack one fact to a row when their card is narrow (owner, 2026-12-04). Short facts paired two to a
// row in the case's narrow Details card wrapped Opened On's date and time onto two lines.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const src = fs.readFileSync(path.join(import.meta.dirname, "../src/components/recipes/detail-section.tsx"), "utf8")

test("DetailSection stacks one fact to a row below its 19rem breakpoint", () => {
  const dl = src.match(/<dl className="([^"]*)"/)?.[1] ?? ""
  assert.match(dl, /(^|\s)grid-cols-1(\s|$)/,
    "Give DetailSection's <dl> grid-cols-1, so a narrow card lists one fact to a row, label over value")
  assert.doesNotMatch(dl, /auto-fill|auto-fit|grid-cols-2|grid-cols-\[repeat/,
    "Do not pair facts up two to a row in a narrow DetailSection: a date and time wrapped onto two lines. Stack them one to a row")
  assert.doesNotMatch(src, /\bwide\??:/, "DetailRow needs no `wide`: every stacked fact already takes a whole row")
})

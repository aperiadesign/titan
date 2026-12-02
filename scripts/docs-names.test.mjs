// Every folder and file under docs/ is named in lowercase, with "-" between words: no capitals, spaces or symbols.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)?$/

function names(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = path.relative(ROOT, path.join(dir, e.name))
    return e.isDirectory() ? [rel, ...names(path.join(dir, e.name))] : [rel]
  })
}

test("the name rule takes lowercase words joined by - and refuses capitals, spaces and symbols", () => {
  for (const ok of ["mastercard-parameters", "pc2-mastercard-merchant-score-increase-vs-baseline.md"]) assert.match(ok, NAME)
  for (const bad of ["Mastercard Parameters", "P#C2 Score.md", "pc2_score.md", "pc2--score.md"]) assert.doesNotMatch(bad, NAME)
})

test("every folder and file under docs/ is lowercase with - for spaces", () => {
  const wrong = names(path.join(ROOT, "docs")).filter((p) => !NAME.test(path.basename(p)))
  assert.deepEqual(wrong, [], `Rename to lowercase words joined by "-", such as docs/mastercard-parameters/pc1-band-level.md`)
})

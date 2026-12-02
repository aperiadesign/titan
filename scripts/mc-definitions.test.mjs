// Each Mastercard parameter's tooltip (MC_DEFINITIONS in src/lib/dq-checks.ts) is the first sentence of "What it
// Discovers" in its doc under docs/mastercard-parameters/, word for word, so no tooltip says something no doc says.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DOCS = path.join(ROOT, "docs/mastercard-parameters")

/** MC_DEFINITIONS' entries, read from the TypeScript source. */
function definitions() {
  const src = fs.readFileSync(path.join(ROOT, "src/lib/dq-checks.ts"), "utf8")
  const block = src.match(/export const MC_DEFINITIONS[^{]*\{([\s\S]*?)\n\}/)
  assert.ok(block, "MC_DEFINITIONS is missing from src/lib/dq-checks.ts")
  return Object.fromEntries([...block[1].matchAll(/"(P#C\d+)":\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], m[2]]))
}

/** Each doc's code and the first sentence of its "What it Discovers". */
function docs() {
  return Object.fromEntries(
    fs.readdirSync(DOCS).filter((f) => /^pc\d+-.*\.md$/.test(f)).map((f) => {
      const text = fs.readFileSync(path.join(DOCS, f), "utf8")
      const section = text.match(/## What it Discovers\s+([^\n]+)/)
      assert.ok(section, `${f} has no "What it Discovers" section`)
      return [`P#C${f.match(/^pc(\d+)/)[1]}`, section[1].match(/^.*?\.(?=\s|$)/)[0]]
    })
  )
}

test("every Mastercard parameter in the tooltips has a doc, and every doc has a tooltip", () => {
  assert.deepEqual(Object.keys(definitions()).sort(), Object.keys(docs()).sort(),
    "Add the parameter's doc to docs/mastercard-parameters/ (named pc<number>-<title>.md), or its definition to MC_DEFINITIONS")
})

test("each tooltip is the first sentence of its doc's What it Discovers, word for word", () => {
  const fromDocs = docs()
  for (const [code, text] of Object.entries(definitions())) {
    assert.equal(text, fromDocs[code],
      `${code}: copy the first sentence of "What it Discovers" from its doc into MC_DEFINITIONS; do not write your own`)
  }
})

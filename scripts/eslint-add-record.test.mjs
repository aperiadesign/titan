// Titan's ESLint rule for the verb of a new record: Add, as ds5's Copy page sets, never Create or Add New.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax"
  )

test("flags Create and Add New for a new record, with what to say instead", async () => {
  for (const code of [
    "export const A = () => <button>Create Case</button>",
    'export const B = () => <div title={"Create Case"} />',
    'export const C = () => <button>Add New Note</button>',
  ]) {
    const [m] = await lint(code)
    assert.ok(m, code)
    assert.match(m.message, /"Add <Item>", such as "Add Case"/)
  }
})

test("allows Add, and Create inside a sentence", async () => {
  assert.deepEqual(await lint("export const A = () => <button>Add Case</button>"), [])
  assert.deepEqual(await lint('export const B = () => <p>{"Users create cases in VisionWeb."}</p>'), [])
})

test("allows Create for what users build themselves: a saved View or a Report", async () => {
  assert.deepEqual(await lint("export const A = () => <button>Create View</button>"), [])
  assert.deepEqual(await lint('export const B = () => <div title={"Create Report"} />'), [])
})

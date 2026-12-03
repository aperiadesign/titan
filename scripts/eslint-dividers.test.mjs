// Titan's ESLint rule that keeps section dividers full width by grouping, not by a negative margin.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax"
  )
const head = 'import { Separator, FieldSeparator, ItemSeparator } from "aperia-ds5"\n'

test("flags a divider pulled through its panel's padding, with what to do instead", async () => {
  for (const el of [
    '<Separator className="-mx-3 data-horizontal:w-[calc(100%+1.5rem)]" />',
    '<FieldSeparator className="-mx-4" />',
    '<Separator className="my-2 -ml-3" />',
  ]) {
    const [m] = await lint(`${head}export const A = () => ${el}`)
    assert.ok(m, el)
    assert.match(m.message, /Give each section its own padding/)
  }
})

test("allows dividers with no negative margin, and negative margins elsewhere", async () => {
  assert.deepEqual(await lint(`${head}export const A = () => <><Separator className="my-2" /><ItemSeparator /></>`), [])
  assert.deepEqual(await lint(`${head}export const B = () => <span className="-mx-1.5 flex" />`), [])
})

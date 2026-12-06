// Titan's ESLint rule that keeps a sheet's footer laid out as aperia-ds5 lays it out (owner, 2026-12-04): the footer did
// not stack on a phone. (A disabled Edit Case drifting to the footer's start was fixed in aperia-ds5 0.5's ReasonTooltip.)

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, pattern) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax" && pattern.test(m.message)
  )
const head = 'import { Button, SheetFooter } from "aperia-ds5"\n'

test("flags a className on SheetFooter, and allows it bare", async () => {
  assert.equal((await lint(`${head}export const X = <SheetFooter className="flex-row"><Button>Go</Button></SheetFooter>\n`, /Give SheetFooter no className/)).length, 1)
  assert.deepEqual(await lint(`${head}export const X = <SheetFooter><Button>Go</Button></SheetFooter>\n`, /Give SheetFooter no className/), [])
})

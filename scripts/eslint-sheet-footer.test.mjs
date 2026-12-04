// Titan's ESLint rules that keep a sheet's footer and a page's actions laid out as aperia-ds5 lays them out (owner,
// 2026-12-04): a disabled Edit Case sat at the far start of the case sheet's footer, and the footer did not stack on a phone.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, pattern) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax" && pattern.test(m.message)
  )
const head = 'import { Button, PageHeader, ReasonTooltip, SheetFooter } from "aperia-ds5"\n'

test("flags a ReasonTooltip straight in a sheet's footer, and says to use ReasonAction", async () => {
  const [m] = await lint(`${head}export const X = <SheetFooter><ReasonTooltip reason="r"><Button disabled>Edit</Button></ReasonTooltip></SheetFooter>\n`, /ReasonAction/)
  assert.ok(m)
})

test("flags a ReasonTooltip in a PageHeader's actions", async () => {
  const code = `${head}export const X = <PageHeader title="T" actions={<><ReasonTooltip reason="r"><Button disabled>Edit</Button></ReasonTooltip><Button>Go</Button></>} />\n`
  assert.equal((await lint(code, /ReasonAction/)).length, 1)
})

test("allows a ReasonTooltip elsewhere, such as on a list's row", async () => {
  assert.deepEqual(await lint(`${head}export const X = <li><ReasonTooltip reason="r"><span>Locked</span></ReasonTooltip></li>\n`, /ReasonAction/), [])
})

test("flags a className on SheetFooter, and allows it bare", async () => {
  assert.equal((await lint(`${head}export const X = <SheetFooter className="flex-row"><Button>Go</Button></SheetFooter>\n`, /Give SheetFooter no className/)).length, 1)
  assert.deepEqual(await lint(`${head}export const X = <SheetFooter><Button>Go</Button></SheetFooter>\n`, /Give SheetFooter no className/), [])
})

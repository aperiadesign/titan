// Titan's ESLint rule that keeps parameters on the standard path (a count that opens their list) instead of joined text.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax"
  )

test("flags parameter codes rendered as joined text, with what to do instead", async () => {
  for (const code of [
    'export const A = ({ a }: { a: { violated: string[] } }) => <span>{a.violated.join(", ")}</span>',
    'export const B = ({ r }: { r: { params: string[] } }) => <span title="x">{r.params.join(", ")}</span>',
    'declare const violatedOf: (r: unknown) => string[]\nexport const C = ({ r }: { r: unknown }) => <span>{violatedOf(r).join(", ")}</span>',
  ]) {
    const [m] = await lint(code)
    assert.ok(m, code)
    assert.match(m.message, /Show them as a count that opens their list: DqDetailsLink .* ParameterCount/)
  }
})

test("allows joined codes outside JSX, such as for search, sort and filters", async () => {
  assert.deepEqual(await lint('export const read = (a: { violated: string[] }) => a.violated.join(", ")'), [])
})

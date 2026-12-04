// Titan's ESLint rule that keeps HTML on one path: RichTextView, which cleans it with DOMPurify before it renders.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath) =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter((m) => m.ruleId === "no-restricted-syntax")
const RAW = 'export const A = ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: html }} />'

test("flags HTML rendered outside RichTextView, with what to do instead", async () => {
  const [m] = await lint(RAW, "src/components/titan/example.tsx")
  assert.ok(m, "dangerouslySetInnerHTML outside rich-text.tsx should be flagged")
  assert.match(m.message, /Show it with RichTextView/)
})

test("allows RichTextView's own HTML, which DOMPurify cleans first", async () => {
  assert.deepEqual(await lint(RAW, "src/components/titan/rich-text.tsx"), [])
})

test("rich-text.tsx still keeps the parameters rule", async () => {
  const code = 'export const B = ({ a }: { a: { violated: string[] } }) => <span>{a.violated.join(", ")}</span>'
  const [m] = await lint(code, "src/components/titan/rich-text.tsx")
  assert.ok(m, "the parameters rule must apply in rich-text.tsx too")
})

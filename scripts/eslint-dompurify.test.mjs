// Titan's ESLint rule that keeps DOMPurify behind cleanHtml (src/lib/rich-text.ts), which is safe on the server.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath) =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter((m) => m.ruleId === "no-restricted-syntax")
const IMPORT = 'import DOMPurify from "dompurify"\nexport const clean = (h: string) => DOMPurify.sanitize(h)\n'

test("flags DOMPurify imported in a component or another lib file, with what to do instead", async () => {
  for (const file of ["src/components/titan/example.tsx", "src/components/titan/rich-text.tsx", "src/lib/example.ts"]) {
    const [m] = await lint(IMPORT, file)
    assert.ok(m, `${file} should not import DOMPurify`)
    assert.match(m.message, /Clean HTML with cleanHtml/)
  }
})

test("allows src/lib/rich-text.ts, where cleanHtml checks for a DOM first", async () => {
  assert.deepEqual(await lint(IMPORT, "src/lib/rich-text.ts"), [])
})

// Titan's ESLint rule that keeps a wrapping ItemTitle's sentence in one span, so it wraps between words.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code) =>
  (await eslint.lintText(code, { filePath: "src/components/titan/example.tsx" }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax"
  )
const head = 'import { ItemTitle } from "aperia-ds5"\nconst e = { actor: "A", action: "b." }\n'

test("flags loose text in a wrapping ItemTitle, with what to do instead", async () => {
  for (const el of [
    '<ItemTitle className="block font-normal"><span>{e.actor}</span> added a comment.</ItemTitle>',
    '<ItemTitle className="block"><span>{e.actor}</span>{e.action}</ItemTitle>',
  ]) {
    const [m] = await lint(`${head}export const A = () => ${el}`)
    assert.ok(m, el)
    assert.match(m.message, /whole sentence in one <span>/)
  }
})

test("allows a wrapping ItemTitle with its sentence in one span, and one-line titles with loose text", async () => {
  const ok = [
    '<ItemTitle className="block font-normal">{/* note */}<span><b>{e.actor}</b> {e.action}</span></ItemTitle>',
    "<ItemTitle>Dana Ruiz</ItemTitle>",
    '<ItemTitle className="blocky">{e.action}</ItemTitle>',
  ]
  for (const el of ok) assert.deepEqual(await lint(`${head}export const A = () => ${el}`), [], el)
})

// Titan's ESLint rule that keeps a save button enabled while the form is empty or wrong (ds5 Errors and Validation).

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath = "src/components/titan/example.tsx") =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter((m) => m.ruleId === "no-restricted-syntax")
const button = (attrs) =>
  `import { Button } from "aperia-ds5"\nexport const A = ({ draft, pending }: { draft: string; pending: boolean }) => <Button ${attrs}>Add Note</Button>`

test("flags a save button disabled until the form is filled, with what to do instead", async () => {
  const [m] = await lint(button('type="submit" disabled={!draft.trim()}'))
  assert.ok(m, "a submit button disabled on the draft should be flagged")
  assert.match(m.message, /Keep it enabled, check the form when it is pressed/)
})

test("allows a save button disabled while its save is under way", async () => {
  assert.deepEqual(await lint(button('type="submit" disabled={pending}')), [])
})

test("leaves other buttons alone, such as an action a role cannot take", async () => {
  assert.deepEqual(await lint(button('variant="outline" disabled={!draft}')), [])
})

test("applies in the files with their own rule blocks too", async () => {
  for (const file of ["src/components/titan/badges.tsx", "src/components/titan/rich-text.tsx"]) {
    const [m] = await lint(button('type="submit" disabled={!draft}'), file)
    assert.ok(m, `${file} should keep the rule`)
  }
})

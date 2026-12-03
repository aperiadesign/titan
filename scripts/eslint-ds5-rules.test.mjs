// aperia-ds5's own lint checks stay on in every file, beside Titan's, and only the pane-as-window pilot imports Radix.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath, rule) =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter((m) => m.ruleId === rule)

// Every file one of Titan's no-restricted-syntax blocks matches, as each replaces the rule's options for its files.
const FILES = [
  "src/components/titan/example.tsx",
  "src/components/titan/badges.tsx",
  "src/components/titan/rich-text.tsx",
  "src/components/titan/pane-window.tsx",
]

test("aperia-ds5's DatePicker check runs beside Titan's rules in every file", async () => {
  for (const file of FILES) {
    const [m] = await lint('export const D = () => <input type="date" />', file, "no-restricted-syntax")
    assert.ok(m, `${file}: start the block's no-restricted-syntax from aperia-ds5's (syntax() in eslint.config.mjs)`)
    assert.match(m.message, /DatePicker/)
  }
})

test("Radix is imported directly only in the pane-as-window pilot", async () => {
  const code = 'import { Dialog } from "radix-ui"\nexport const R = Dialog.Root'
  const [m] = await lint(code, "src/components/titan/example.tsx", "no-restricted-imports")
  assert.ok(m, "a direct Radix import outside pane-window.tsx should be flagged")
  assert.deepEqual(await lint(code, "src/components/titan/pane-window.tsx", "no-restricted-imports"), [])
})

test("the pilot keeps every other import rule", async () => {
  const [m] = await lint('import { toast } from "sonner"\nexport const T = toast', "src/components/titan/pane-window.tsx", "no-restricted-imports")
  assert.ok(m, "pane-window.tsx should still import toast from aperia-ds5")
})

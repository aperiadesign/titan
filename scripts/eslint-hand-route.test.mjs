// Titan's ESLint rule that keeps merchant, case and queue addresses in src/lib/routes.ts, so a merchant opened from a
// queue stays under that queue (owner, 2026-12-03).

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath = "src/components/titan/example.tsx") =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax" && /address by hand/.test(m.message)
  )

test("flags a merchant, case or queue address written by hand, with what to use instead", async () => {
  for (const code of [
    "export const a = (mid: string) => `/merchants/${mid}`\n",
    "export const a = (mid: string, id: string) => `/merchants/${mid}/cases/${id}`\n",
    "export const a = (q: string) => `/queues/${q}/assignment`\n",
  ]) {
    for (const file of ["src/components/titan/example.tsx", "src/lib/example.ts"]) {
      const [m] = await lint(code, file)
      assert.ok(m, `${file}: ${code.trim()} should be flagged`)
      assert.match(m.message, /merchantHref/)
    }
  }
})

test("allows src/lib/routes.ts, where the addresses are built, and other template text", async () => {
  assert.deepEqual(await lint("export const a = (mid: string) => `/merchants/${mid}`\n", "src/lib/routes.ts"), [])
  assert.deepEqual(await lint("export const a = (n: number) => `${n} merchants`\n"), [])
})

// Titan's ESLint rule that keeps status colors in one place, picked by meaning, so one color never means two things.

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath = "src/components/titan/example.tsx") =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter((m) => m.ruleId === "no-restricted-syntax")

test("flags a status color set outside badges.tsx, with what to do instead", async () => {
  for (const code of [
    'export const A = () => <span className="bg-status-settled text-white">Yes</span>',
    'export const B = () => <span className="gap-1 bg-amber-300 text-amber-950">WIP</span>',
    'export const C = ({ x }: { x: string }) => <div className={`p-2 ${x} border-amber-300 bg-amber-50`} />',
    'export const D = () => <div className="*:[svg]:text-status-progress" />',
  ]) {
    const [m] = await lint(code)
    assert.ok(m, code)
    assert.match(m.message, /Give the status a meaning in src\/components\/titan\/badges.tsx/)
  }
})

test("allows status colors in badges.tsx, where each comes from its meaning", async () => {
  assert.deepEqual(await lint('export const A = { settled: "bg-status-settled text-white" }', "src/components/titan/badges.tsx"), [])
})

test("allows other colors, such as the band colors and amber outside a status", async () => {
  assert.deepEqual(await lint('export const A = () => <span className="text-amber-600 bg-muted" />'), [])
})

// The type check runs before every push, as Vercel's build runs it: a type error that lint and tests missed failed the
// deploy of 62a31a2 (2026-12-04).

import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const pkg = JSON.parse(readFileSync("package.json", "utf8"))

test("npm run check runs the TypeScript check, and the pre-push hook runs npm run check", () => {
  assert.match(pkg.scripts.typecheck ?? "", /\btsc\b.*--noEmit/, 'Keep "typecheck": "tsc --noEmit" in package.json')
  assert.match(pkg.scripts.check, /npm run typecheck/,
    "Keep npm run typecheck in npm run check: Vercel's build stops on a type error, so the push must catch it first")
  assert.match(readFileSync(".githooks/pre-push", "utf8"), /npm run --silent check/, "Keep the pre-push hook running npm run check")
})

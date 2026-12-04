import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import { checkCss, declaredTokens } from "./check-css.mjs"

const ds = new Set(["--sidebar", "--sidebar-primary", "--primary", "--chart-1", "--color-chart-1", "--font-sans"])

test("flags an aperia-ds5 token the app sets, with what to do instead", () => {
  const problems = checkCss(":root {\n  --sidebar: transparent;\n}", "a.css", ds)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /a\.css:2 {2}sets --sidebar, an aperia-ds5 token\. Remove it and use the ds5 default/)
})

test("allows what the app decides: chart colors and its font", () => {
  assert.deepEqual(checkCss(":root { --chart-1: #000; --font-sans: Inter; }", "a.css", ds), [])
})

test("allows the app's own tokens, such as status and avatar colors", () => {
  assert.deepEqual(checkCss(":root { --status-wip: #a16207; --avatar-1: #e0f2fe; }", "a.css", ds), [])
})

test("ignores tokens that are only read with var()", () => {
  assert.deepEqual(checkCss(".x { color: var(--primary); }", "a.css", ds), [])
})

test("ignores tokens and gradients inside comments", () => {
  assert.deepEqual(checkCss("/* --sidebar: red; linear-gradient( */ .x {}", "a.css", ds), [])
})

test("flags a gradient, with what to do instead", () => {
  for (const g of ["linear-gradient(", "radial-gradient(", "conic-gradient(", "repeating-linear-gradient("]) {
    const problems = checkCss(`.x {\n  background: ${g}red, blue);\n}`, "a.css", ds)
    assert.equal(problems.length, 1, g)
    assert.match(problems[0], /a\.css:2 {2}paints a gradient\. aperia-ds5 surfaces are flat/)
  }
})

test("reads the token list from aperia-ds5's base.css", () => {
  const tokens = declaredTokens(fs.readFileSync("node_modules/aperia-ds5/styles/base.css", "utf8"))
  for (const t of ["--sidebar", "--primary", "--background"]) assert.ok(tokens.has(t), t)
})

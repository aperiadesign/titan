// Every color the app owns in titan.css (chart, status and avatar) has a Dark value in its .dark block, so nothing keeps
// its Light look on Dark's fills (ds5 Color: every color works in Light and in Dark).

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const CSS = fs.readFileSync(path.join(ROOT, "src/app/titan.css"), "utf8")
const COLOR = /^--(chart|status|avatar)-/

/** The custom properties a top-level rule with this exact selector declares. */
export function tokensOf(css, selector) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const found = new Set()
  const re = new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "g")
  for (const m of clean.matchAll(re)) for (const t of m[1].matchAll(/(--[\w-]+)\s*:/g)) found.add(t[1])
  return found
}

/** The app colors set for Light (:root) with no Dark value (.dark). */
export function missingDark(css) {
  const dark = tokensOf(css, ".dark")
  return [...tokensOf(css, ":root")].filter((t) => COLOR.test(t) && !dark.has(t))
}

test("the check finds a Light color with no Dark value, and ignores what is not a color", () => {
  const css = ":root { --chart-1: #000; --avatar-1: #fff; --font-sans: x; } .dark { --chart-1: #111; }"
  assert.deepEqual(missingDark(css), ["--avatar-1"])
})

test("every chart, status and avatar color in titan.css has a Dark value", () => {
  assert.ok(tokensOf(CSS, ":root").size > 0, "titan.css should set the app's colors in :root")
  assert.deepEqual(missingDark(CSS), [],
    "Add a Dark value for each of these to the .dark block in src/app/titan.css, lighter for a line or a chart and a deep fill with pale text for an avatar")
})

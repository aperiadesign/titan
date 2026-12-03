// The theme is Light or Dark only, switched from the account menu by one item, as ds5's account-menu recipe has it.
// There is no System option: the app starts Light whatever the device is set to. Read from the source, so it runs
// without the app.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8")
const layout = read("src/app/layout.tsx")
const sidebar = read("src/components/titan/app-sidebar.tsx")

test("the theme starts Light and never follows the device", () => {
  const provider = layout.match(/<ThemeProvider\b[^>]*>/)?.[0] ?? ""
  assert.ok(provider, "Wrap the app in ds5's ThemeProvider in src/app/layout.tsx")
  assert.match(provider, /enableSystem=\{false\}/, 'Pass enableSystem={false} to ThemeProvider: the app has no System theme')
  assert.match(provider, /defaultTheme="light"/, 'Pass defaultTheme="light" to ThemeProvider, so the app starts Light')
})

test("the account menu switches the theme with one item, and offers no System", () => {
  assert.doesNotMatch(sidebar, /value="system"|>\s*System\s*</,
    'Remove the System option: the account menu has one item, "Dark Theme" in Light and "Light Theme" in Dark')
  assert.match(sidebar, /Dark Theme/, 'Label the theme item "Dark Theme" in Light, as ds5\'s account-menu recipe does')
  assert.match(sidebar, /Light Theme/, 'Label the theme item "Light Theme" in Dark, as ds5\'s account-menu recipe does')
})

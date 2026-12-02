// Every page's tab title says where users are, most specific first, ending in "Aperia Risk": "Harbor Lane Bistro LLC ·
// Alerted Merchants · Aperia Risk". Read from the source, so it runs without the app.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const APP = path.join(ROOT, "src/app")
const TEMPLATE = 'template: "%s · Aperia Risk"'

function files(dir, name) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? files(full, name) : e.name === name ? [full] : []
  })
}

const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "")
const setsTitle = (src) => /export (async )?function generateMetadata|export const metadata[^=]*=\s*\{[^}]*title/.test(src)
const rel = (f) => path.relative(ROOT, f)

test("every page sets its tab title, in its page or its own folder's layout", () => {
  const missing = files(APP, "page.tsx")
    .filter((page) => !/^\s*redirect\(/m.test(read(page)))
    .filter((page) => !setsTitle(read(page)) && !setsTitle(read(path.join(path.dirname(page), "layout.tsx"))))
    .map(rel)
  assert.deepEqual(missing, [],
    'Give each page a tab title: export generateMetadata (or metadata) with its title, most specific first, such as "Queue Assignment · <queue name>"')
})

test("every layout that sets a title keeps the template, so pages under it still end in Aperia Risk", () => {
  const broken = files(APP, "layout.tsx")
    .filter((f) => setsTitle(read(f)) && !read(f).includes(TEMPLATE))
    .map(rel)
  assert.deepEqual(broken, [],
    `A layout's plain title drops the template for every page under it. Write title: { default: "...", ${TEMPLATE} }`)
})

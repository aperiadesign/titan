// Every tab title is short: the feature, then the app, such as "Alerted Merchants · Aperia Risk". A record's name (a
// queue's, a merchant's) never goes in it. Read from the source, so it runs without the app.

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

/** A page's title: from the page, or the nearest layout above it, but not the root's bare app name. */
function titleSource(page) {
  for (let dir = path.dirname(page); dir !== APP; dir = path.dirname(dir)) {
    for (const f of [dir === path.dirname(page) ? page : null, path.join(dir, "layout.tsx")].filter(Boolean)) {
      if (setsTitle(read(f))) return f
    }
  }
  return null
}

test("every page's tab title names its feature", () => {
  const missing = files(APP, "page.tsx")
    .filter((page) => !/^\s*redirect\(/m.test(read(page)))
    .filter((page) => !titleSource(page))
    .map(rel)
  assert.deepEqual(missing, [],
    'Give the page its feature\'s tab title: export const metadata = { title: "<Feature>" } in the page, or in its section\'s layout')
})

test("a tab title is a fixed feature name, never a record's name", () => {
  const dynamic = [...files(APP, "page.tsx"), ...files(APP, "layout.tsx")]
    .filter((f) => /export (async )?function generateMetadata|title:\s*`/.test(read(f)))
    .map(rel)
  assert.deepEqual(dynamic, [],
    'Keep the tab title short: the feature only, such as "Queues", not a queue\'s or a merchant\'s name. Use a fixed metadata title, no generateMetadata')
})

test("every layout that sets a title keeps the template, so pages under it still end in Aperia Risk", () => {
  const broken = files(APP, "layout.tsx")
    .filter((f) => setsTitle(read(f)) && !read(f).includes(TEMPLATE))
    .map(rel)
  assert.deepEqual(broken, [],
    `A layout's plain title drops the template for every page under it. Write title: { default: "...", ${TEMPLATE} }`)
})

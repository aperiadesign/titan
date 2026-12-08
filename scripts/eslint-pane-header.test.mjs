// Titan's ESLint rule that keeps the pane header and its breadcrumb out (owner, 2026-12-03).

import { test } from "node:test"
import assert from "node:assert/strict"
import { ESLint } from "eslint"

const eslint = new ESLint()
const lint = async (code, filePath = "src/components/titan/example.tsx") =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter(
    (m) => m.ruleId === "no-restricted-syntax" && /no pane header/.test(m.message)
  )

test("flags the pane header, the page crumb and every breadcrumb part, with what to do instead", async () => {
  for (const name of ["AppHeader", "PageCrumb", "Breadcrumb", "BreadcrumbTrail", "BreadcrumbBack", "BreadcrumbLink"]) {
    const [m] = await lint(`import { ${name} } from "aperia-ds5"\nexport const X = ${name}\n`)
    assert.ok(m, `${name} should be flagged`)
    assert.match(m.message, /PageHeader/)
  }
})

test("flags it in the files with their own rule list too", async () => {
  for (const file of ["src/components/titan/badges.tsx", "src/components/titan/rich-text.tsx"]) {
    assert.equal((await lint('import { AppHeader } from "aperia-ds5"\nexport const X = AppHeader\n', file)).length, 1, file)
  }
})

test("allows the page column and the page header", async () => {
  assert.deepEqual(await lint('import { AppPaneContent, PageHeader } from "aperia-ds5"\nexport const X = [AppPaneContent, PageHeader]\n'), [])
})

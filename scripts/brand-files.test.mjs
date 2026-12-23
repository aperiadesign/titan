// An image that is on disk but not in git shows on the author's computer and is broken on the deployed site.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean)

const brandPaths = (source) => [...source.matchAll(/["'`(](\/brand\/[\w./-]+)/g)].map((match) => match[1])
const missing = (paths, committed) => paths.filter((file) => !committed.includes(`public${file}`))

test("finds each brand image that is not in git, and passes one that is", () => {
  const paths = brandPaths(`<img src="/brand/a.svg" /> <img src='/brand/b.png' /> url(/brand/c.svg)`)
  assert.deepEqual(paths, ["/brand/a.svg", "/brand/b.png", "/brand/c.svg"])
  assert.deepEqual(missing(paths, ["public/brand/a.svg", "public/brand/c.svg"]), ["/brand/b.png"])
})

test("every brand image the app shows is committed", () => {
  const sources = git("ls-files", "src").filter((file) => /\.(tsx?|css)$/.test(file) && fs.existsSync(path.join(ROOT, file)))
  const paths = sources.flatMap((file) => brandPaths(fs.readFileSync(path.join(ROOT, file), "utf8")))
  assert.ok(paths.length > 0, "Found no /brand/ image in src. Update the pattern in this test.")
  const committed = git("ls-tree", "-r", "--name-only", "HEAD", "public/brand")
  assert.deepEqual(missing(paths, committed), [], "Commit these images from public/, or correct their paths in src.")
})

const showsTitanRiskLogo = (source) => /<img\s+src="\/brand\/titan-risk\.svg"\s+alt="Titan Risk"/.test(source)

test("tells the Titan Risk logo from another logo", () => {
  assert.ok(showsTitanRiskLogo(`<img src="/brand/titan-risk.svg" alt="Titan Risk" className="h-6" />`))
  assert.ok(!showsTitanRiskLogo(`<img src="/brand/aperia-risk.svg" alt="Aperia Risk" className="h-8" />`))
  assert.ok(!showsTitanRiskLogo(`<img src="/brand/titan-risk.svg" alt="Aperia Risk" />`))
})

test("the sidebar and Login show the Titan Risk logo", () => {
  const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8")
  assert.ok(showsTitanRiskLogo(read("src/components/titan/app-logo.tsx")),
    "Show /brand/titan-risk.svg with alt=\"Titan Risk\" in AppLogo. The app is named Titan Risk.")
  for (const file of ["src/components/titan/app-sidebar.tsx", "src/app/login/page.tsx"])
    assert.match(read(file), /<AppLogo \/>/, `Show the logo with <AppLogo /> in ${file}.`)
})

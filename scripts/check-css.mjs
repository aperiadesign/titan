// Checks Titan's CSS against aperia-ds5, so the app does not drift from the shared look.
// The token list comes from aperia-ds5's own base.css, so it follows each ds5 release with no copy kept here.
//
// It fails when app CSS:
//   - sets a token aperia-ds5 defines, other than the ones its Color page says the app decides;
//   - paints a gradient (aperia-ds5 uses flat surfaces);
//   - keeps a temporary override of aperia-ds5 past the version it patches. Each one opens with
//     "/* TEMP aperia-ds5 <version>:", the version installed when it was written; once aperia-ds5 is updated, it fails
//     until the override is removed (owner, 2026-12-07: a 0.4.3 override outlived its fix into 0.5.0-beta.1).
//
// Run: node scripts/check-css.mjs

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const BASE_CSS = path.join(ROOT, "node_modules/aperia-ds5/styles/base.css")

// What aperia-ds5 leaves to the app: chart colors (Color, The app decides) and the font it loads (For Developers).
// Status and avatar colors are the app's own tokens, which base.css does not define, so they pass on their own.
export const APP_OWNED = [/^--chart-\d+$/, /^--color-chart-\d+$/, /^--font-sans$/]

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
}

export function declaredTokens(css) {
  const tokens = new Set()
  for (const m of stripComments(css).matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)) tokens.add(m[1])
  return tokens
}

function lineOf(css, index) {
  return css.slice(0, index).split("\n").length
}

export function checkCss(css, file, dsTokens) {
  const problems = []
  const clean = stripComments(css)
  for (const m of clean.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)) {
    const token = m[1]
    if (!dsTokens.has(token) || APP_OWNED.some((re) => re.test(token))) continue
    problems.push(
      `${file}:${lineOf(css, m.index)}  sets ${token}, an aperia-ds5 token. ` +
        "Remove it and use the ds5 default; the app sets only its chart, status and avatar colors and its font. " +
        "If ds5's value is wrong for every app, raise it on aperia-ds5.",
    )
  }
  for (const m of clean.matchAll(/\b(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(/g)) {
    problems.push(
      `${file}:${lineOf(css, m.index)}  paints a gradient. ` +
        "aperia-ds5 surfaces are flat: use a ds5 token such as bg-sidebar or bg-background.",
    )
  }
  return problems
}

/** A temporary override of aperia-ds5 that has outlived the version it patches, or names none. */
export function checkOverrides(css, file, version) {
  const problems = []
  for (const m of css.matchAll(/\/\*\s*TEMP\b([^*]*)/g)) {
    const named = m[1].match(/^\s+aperia-ds5 (\d+\.\d+\.\d+(?:-[\w.]+)?):/)?.[1]
    const at = `${file}:${lineOf(css, m.index)}`
    if (!named)
      problems.push(
        `${at}  a TEMP override names no version. Open it with "/* TEMP aperia-ds5 ${version}:", the version it patches, ` +
          "so it is removed when aperia-ds5 is updated.",
      )
    else if (named !== version)
      problems.push(
        `${at}  a TEMP override of aperia-ds5 ${named} outlived it: ${version} is installed. Remove the block and check ` +
          `the screen; only if ${version} still lacks the fix, re-tag it "TEMP aperia-ds5 ${version}:" and raise it on aperia-ds5.`,
      )
  }
  return problems
}

function appCssFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return appCssFiles(full)
    return e.name.endsWith(".css") ? [full] : []
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(BASE_CSS)) {
    console.error(`check-css: ${BASE_CSS} is missing. Run npm install.`)
    process.exit(1)
  }
  const dsTokens = declaredTokens(fs.readFileSync(BASE_CSS, "utf8"))
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules/aperia-ds5/package.json"), "utf8")).version
  const problems = appCssFiles(path.join(ROOT, "src")).flatMap((f) => {
    const css = fs.readFileSync(f, "utf8")
    const file = path.relative(ROOT, f)
    return [...checkCss(css, file, dsTokens), ...checkOverrides(css, file, version)]
  })
  if (problems.length) {
    console.error(problems.join("\n"))
    console.error(`\ncheck-css: ${problems.length} problem(s).`)
    process.exit(1)
  }
  console.log(`check-css: app CSS keeps to aperia-ds5 (${dsTokens.size} ds5 tokens checked).`)
}

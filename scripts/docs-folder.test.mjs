// Every doc lives under docs/. The only Markdown files outside it are the ones tools read from a fixed place:
// README.md, CLAUDE.md and AGENTS.md at the root, and Claude Code's own files under .claude/.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const ROOT_ALLOWED = new Set(["README.md", "CLAUDE.md", "AGENTS.md"])
export const SKIPPED_DIRS = new Set(["docs", "node_modules", ".git", ".next", ".claude", "out", "build", "coverage"])

/** Markdown files (relative paths) that sit outside docs/ and are not allowed there. */
export function strayDocs(dir, root = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    const rel = path.relative(root, full)
    if (e.isDirectory()) return dir === root && SKIPPED_DIRS.has(e.name) ? [] : e.name === "node_modules" ? [] : strayDocs(full, root)
    if (!/\.(md|mdx)$/i.test(e.name)) return []
    return dir === root && ROOT_ALLOWED.has(e.name) ? [] : [rel]
  })
}

test("the rule allows README, CLAUDE and AGENTS at the root and refuses other Markdown outside docs/", () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "docs-folder-"))
  try {
    for (const f of ["README.md", "CLAUDE.md", "AGENTS.md", "notes.md", "src/feature/spec.md", "docs/ok.md", ".claude/skill.md"]) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true })
      fs.writeFileSync(path.join(tmp, f), "#")
    }
    assert.deepEqual(strayDocs(tmp).sort(), ["notes.md", path.join("src", "feature", "spec.md")])
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test("every doc is under docs/", () => {
  assert.deepEqual(
    strayDocs(ROOT),
    [],
    'Move these into docs/, in a folder named for the topic with lowercase words joined by "-", ' +
      "such as docs/design-drafts/dialog.md. Only README.md, CLAUDE.md and AGENTS.md stay at the root.",
  )
})

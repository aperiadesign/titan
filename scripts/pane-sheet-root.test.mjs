// A pane's sheet is rooted in aperia-ds5's Sheet (owner, 2026-12-07): aperia-ds5 0.5's SheetForm checks before its sheet
// closes with useBeforeClose, which needs the Sheet's root, and Add Case and Edit Case crashed ("useBeforeClose must be
// inside a Sheet or a Dialog") in a pane sheet built on a bare Radix Dialog. SheetForm asks Unsaved Changes itself, so
// the pane sheet keeps no check of its own.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.join(import.meta.dirname, "..")
const pane = fs.readFileSync(path.join(ROOT, "src/components/titan/pane-window.tsx"), "utf8")
const fn = pane.slice(pane.indexOf("export function PaneSheet("))

test("a pane's sheet is rooted in aperia-ds5's Sheet, so SheetForm's checks run", () => {
  assert.match(fn, /<Sheet open=\{open\} onOpenChange=\{onOpenChange\} modal=\{false\}>/,
    "Root PaneSheet in aperia-ds5's <Sheet open={open} onOpenChange={onOpenChange} modal={false}>, not Radix's Dialog.Root, so a SheetForm inside can check before it closes.")
  assert.doesNotMatch(fn, /<Dialog\.Root\b/, "Do not root PaneSheet in Radix's Dialog.Root: SheetForm's useBeforeClose throws outside aperia-ds5's Sheet.")
})

test("a pane's sheet closes from its dimmed pane through the sheet's checks, and asks nothing of its own", () => {
  assert.match(fn, /<SheetClose asChild>\s*<div aria-hidden className="absolute inset-0/,
    "Make the dimmed pane under a PaneSheet a SheetClose, so a click on it runs the sheet's checks (Unsaved Changes) before it closes.")
  assert.doesNotMatch(pane, /Unsaved Changes<\/AlertDialogTitle>|useReportDirty/,
    "Do not ask Unsaved Changes in pane-window.tsx: aperia-ds5's SheetForm asks it, and two checks would ask twice.")
})

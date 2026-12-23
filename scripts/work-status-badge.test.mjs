// Work Status reads the same everywhere (owner, 2026-12-09): WIP held by you has no icon, WIP held by someone else a
// lock with who holds it, Worked a check. Parameter Violation History drew its own badge, with a spinner on WIP.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (f) => fs.readFileSync(path.join(import.meta.dirname, "..", f), "utf8")
const FILES = [
  "src/components/titan/alert-activity.tsx",
  "src/components/titan/alert-grid.tsx",
  "src/app/(shell)/merchants/[mid]/merchant-detail.tsx",
]

test("every Work Status cell shows WorkStatusBadge, never a badge of its own", () => {
  for (const f of FILES) {
    const src = read(f)
    assert.doesNotMatch(src, /STATUS_BADGE\[|<StatusIcon\b/, `Show a work status in ${f} with WorkStatusBadge: it alone knows whose lock a WIP is.`)
    assert.match(src, /<WorkStatusBadge\b/, `Show the work status in ${f} with WorkStatusBadge.`)
  }
})

test("WIP has no icon of its own: only someone else's lock shows one", () => {
  const badges = read("src/components/titan/badges.tsx")
  const icon = badges.slice(badges.indexOf("export function StatusIcon"), badges.indexOf("}", badges.indexOf("export function StatusIcon")))
  assert.doesNotMatch(icon, /"wip"/, "Give WIP no icon in StatusIcon: WorkStatusBadge adds a lock only when someone else holds it.")
})

test("a history row carries who holds its work, so its badge can tell whose lock it is", () => {
  assert.match(read("src/lib/data.ts"), /MerchantAlertHistoryRow = AlertHistoryRow & \{ queueId: string; assignee\?: string \}/,
    "Keep assignee on MerchantAlertHistoryRow, for WorkStatusBadge.")
})

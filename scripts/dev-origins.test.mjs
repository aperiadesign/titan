// The dev server must work from a phone on the same network (owner, 2026-12-07): Next.js blocks its dev scripts for any
// address but localhost unless allowedDevOrigins lists it, and the page opened from a phone took no taps.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const config = fs.readFileSync(path.join(import.meta.dirname, "..", "next.config.ts"), "utf8")

test("the dev server allows private network addresses, so a phone can test it", () => {
  const origins = config.match(/allowedDevOrigins:\s*\[([^\]]*)\]/)?.[1] ?? ""
  for (const range of ["192.168.*.*", "10.*.*.*", "172.16.*.*"])
    assert.ok(origins.includes(`"${range}"`),
      `List "${range}" in allowedDevOrigins in next.config.ts, so the dev server works when a phone opens it by this Mac's network address.`)
})

// The app's structure (src/lib/routes.ts): every page sits under its parent's address, as a breadcrumb would read it,
// though Titan shows none. Node runs the TypeScript as it is: routes.ts imports nothing.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { caseHref, casePaneHref, merchantHref, queueOfPath, sectionOf } from "../src/lib/routes.ts"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8")

test("a merchant opened from a queue sits under that queue, and its sidebar entry stays Queues", () => {
  const href = merchantHref("492001837716", queueOfPath("/queues/mc-default-monitoring"))
  assert.equal(href, "/queues/mc-default-monitoring/merchants/492001837716",
    "Open a merchant from a queue's page at merchantHref(mid, queueOfPath(pathname)), under the queue")
  assert.equal(sectionOf(href), "/queues", "A merchant opened from a queue keeps Queues lit in the sidebar")
  assert.equal(queueOfPath(href), "mc-default-monitoring", "A page under a queue reads its queue from the address")
})

test("a merchant opened from Alerted Merchants sits under it", () => {
  const href = merchantHref("492001837716", queueOfPath("/merchants"))
  assert.equal(href, "/merchants/492001837716")
  assert.equal(sectionOf(href), "/merchants")
})

test("a case stays under the address its merchant was opened at, on its own page and in the pane", () => {
  assert.equal(caseHref("m1", "104882", "q1"), "/queues/q1/merchants/m1/cases/104882")
  assert.equal(caseHref("m1", "104882"), "/merchants/m1/cases/104882")
  assert.equal(casePaneHref("m1", "104882", "q1"), "/queues/q1/merchants/m1?case=104882",
    "Keep the open case in the merchant's address (?case=), so Back closes the pane")
})

test("both addresses render the same merchant page and the same case page, so they cannot drift apart", () => {
  for (const f of ["src/app/merchants/[mid]/page.tsx", "src/app/queues/[queueId]/merchants/[mid]/page.tsx"]) {
    assert.match(read(f), /<MerchantDetail mid=\{mid\} \/>/, `${f} should render MerchantDetail, the one merchant page`)
  }
  for (const f of ["src/app/merchants/[mid]/cases/[caseId]/page.tsx", "src/app/queues/[queueId]/merchants/[mid]/cases/[caseId]/page.tsx"]) {
    assert.match(read(f), /<CasePage mid=\{mid\} id=\{caseId\} \/>/, `${f} should render CasePage, the one case page`)
  }
})

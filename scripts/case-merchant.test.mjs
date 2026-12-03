// A case's page names the merchant it belongs to, as a link back to that merchant, so a case opened on its own page
// or from a shared link still says whose it is. Read from the source, so it runs without the app.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const src = fs.readFileSync(path.join(ROOT, "src/components/titan/case-pane.tsx"), "utf8")

/** The text of CaseView's PageHeader `properties` array. */
function properties(code) {
  const start = code.indexOf("properties={[")
  return start < 0 ? "" : code.slice(start, code.indexOf("]}", start))
}

test("the case's page header lists its Merchant first, linked to the merchant's page", () => {
  const props = properties(src)
  assert.ok(props, "CaseView's PageHeader should list the case's properties")
  const first = props.match(/\[\s*"([^"]+)"/)?.[1]
  assert.equal(first, "Merchant",
    'List "Merchant" as the case\'s first property in CaseView (src/components/titan/case-pane.tsx), so users see whose case it is')
  assert.match(props, /href=\{merchantHref\(merchant\.mid, queueId\)\}/,
    "Link the Merchant property to merchantHref(merchant.mid, queueId) in a RecordLink, so users go back to the merchant under the queue they came from")
})

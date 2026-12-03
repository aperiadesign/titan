// The rich text helpers (src/lib/rich-text.ts): what a comment says, whether it says anything, and which formats it uses.

import { test } from "node:test"
import assert from "node:assert/strict"

import { RICH_TEXT_TAGS, formatsIn, htmlOf, isBlank, textOf } from "../src/lib/rich-text.ts"

test("an empty editor's comment is blank, so it is not saved as a comment", () => {
  for (const html of ["", "<p></p>", "<p> </p><p></p>", "<ul><li><p></p></li></ul>"]) {
    assert.equal(isBlank(html), true, `${JSON.stringify(html)} says nothing: check comments with isBlank, not trim()`)
  }
  assert.equal(isBlank("<p>Hold</p>"), false)
})

test("a comment's text drops its tags and reads its entities", () => {
  assert.equal(textOf("<p>Keyed <strong>74%</strong> &amp; rising</p><ul><li><p>One</p></li></ul>"), "Keyed 74% & rising\nOne")
})

test("plain text becomes paragraphs, escaped", () => {
  assert.equal(htmlOf("a < b\nc"), "<p>a &lt; b</p><p>c</p>")
})

test("formats are counted from Titan's tags and VisionWeb's", () => {
  assert.deepEqual(formatsIn("<p><b>x</b></p><ol><li>y</li></ol>"), {
    bold: true, italic: false, underline: false, bulletList: false, numberedList: true,
  })
})

test("a comment keeps no tag that can run code or restyle the page", () => {
  for (const tag of ["script", "style", "iframe", "img", "a", "span", "font"]) {
    assert.ok(!RICH_TEXT_TAGS.includes(tag), `Remove <${tag}> from RICH_TEXT_TAGS: a comment never needs it`)
  }
})

test("cleaning a comment on the server, with no DOM, gives nothing instead of crashing the page", async () => {
  const { cleanHtml } = await import("../src/lib/rich-text.ts")
  assert.equal(cleanHtml('<p>Hold<script>alert(1)</script></p>'), "",
    "cleanHtml runs while the server renders: return \"\" when DOMPurify.isSupported is false, never call sanitize there")
})

// Rich text as VisionWeb stores a case comment: HTML. Titan writes it with RichTextEditor and shows it with RichTextView
// (src/components/titan/rich-text.tsx). It imports only DOMPurify, so scripts/rich-text.test.mjs runs it as it is.

import DOMPurify from "dompurify"

/** The tags a comment keeps, whoever wrote it: Titan's editor writes the first five; VisionWeb's editor also writes b, i,
 * div and br. Everything else, and every attribute, is dropped before a comment shows. */
export const RICH_TEXT_TAGS = ["p", "strong", "em", "u", "ul", "ol", "li", "b", "i", "div", "br"]

/**
 * A comment's HTML with every tag but RICH_TEXT_TAGS and every attribute removed, so it can never run a script or restyle
 * the page. The one place Titan cleans HTML. DOMPurify needs a browser's DOM: on the server it has no `sanitize`, so this
 * returns "" there, and RichTextView shows a comment once the page is in the browser. Calling `DOMPurify.sanitize` while
 * the server renders crashed the case page (a 500).
 */
export function cleanHtml(html: string) {
  if (!DOMPurify.isSupported) return ""
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: RICH_TEXT_TAGS, ALLOWED_ATTR: [] })
}

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" }

/** A comment's words without its tags: what it says, for its length and for whether it says anything. */
export function textOf(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|div)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    .replace(/\n+$/, "")
}

/** Whether a comment says nothing: an empty editor still holds "<p></p>". */
export const isBlank = (html: string) => textOf(html).trim() === ""

/** Plain text as rich text, each line a paragraph, for a comment written before the editor. */
export function htmlOf(text: string) {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return text
    .split("\n")
    .map((line) => `<p>${escape(line)}</p>`)
    .join("")
}

/** Which formats a comment uses, for learning what analysts need from the editor before it moves to aperia-ds5. */
export function formatsIn(html: string) {
  const has = (re: RegExp) => re.test(html)
  return {
    bold: has(/<(strong|b)\b/i),
    italic: has(/<(em|i)\b/i),
    underline: has(/<u\b/i),
    bulletList: has(/<ul\b/i),
    numberedList: has(/<ol\b/i),
  }
}

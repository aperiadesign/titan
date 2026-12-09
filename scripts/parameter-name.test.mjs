// The merchant page's MVP requirement (owner, 2026-12-07): Merchant Information labels the risk level "Mastercard Risk
// Level". Every parameter follows the parameter pattern (owner, 2026-12-08): its code, then a help mark whose tooltip
// holds its name and definition; Violated Parameters no longer shows the name inline.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")

test("Violated Parameters follows the parameter pattern", () => {
  const src = read("src/components/titan/alert-activity.tsx")
  const body = src.slice(src.indexOf("export function ViolatedParameters"), src.indexOf("export function", src.indexOf("export function ViolatedParameters") + 1))
  assert.match(body, /<ParameterCode code=\{p\.code\} \/>/,
    "In ViolatedParameters, render the parameter cell as <ParameterCode code={p.code} />: the code, then the help mark with the name and definition in its tooltip (owner, 2026-12-08).")
})

test("ParameterCode shows the code, then the help mark, never the name inline", () => {
  const src = read("src/components/titan/parameter-help.tsx")
  assert.doesNotMatch(src, /\bnamed\b/,
    "Keep ParameterCode to the parameter pattern: the code, then the help mark. The name and definition go in the tooltip only (owner, 2026-12-08).")
  assert.match(src, /\{code\}\s*<ParameterHelp code=\{code\} \/>/,
    "ParameterCode renders {code} then <ParameterHelp code={code} />.")
})

test("Merchant Information labels the risk level Mastercard Risk Level", () => {
  const src = read("src/components/titan/merchant-info-card.tsx")
  assert.match(src, /<DetailRow label="Mastercard Risk Level">\{mcBand\(merchant\.mcScore\)\}<\/DetailRow>/,
    'Keep a Risk Profile row <DetailRow label="Mastercard Risk Level">{mcBand(merchant.mcScore)}</DetailRow>: the requirement names it Mastercard Risk Level, not Risk Level, and does not drop it.')
  assert.doesNotMatch(src, /label="Risk Level"/, 'Label the row "Mastercard Risk Level", not "Risk Level", so it is not taken for VisionWeb\'s.')
})

test("Violated Parameters fills the width with three equal columns", () => {
  const src = read("src/components/titan/alert-activity.tsx")
  const body = src.slice(src.indexOf("export function ViolatedParameters"), src.indexOf("export function", src.indexOf("export function ViolatedParameters") + 1))
  assert.match(body, /header: "Parameter",\s*meta: \{ cellClassName: "w-1\/3" \}/,
    'Give the Parameter column cellClassName "w-1/3": the three columns fill the width equally (owner, 2026-12-08).')
  for (const header of ["Alert Date", "Last Alert Date"])
    assert.match(body, new RegExp(`header: "${header}",\\s*meta: \\{ cellClassName: "w-1/3 whitespace-nowrap tabular-nums" \\}`),
      `Give the ${header} column cellClassName "w-1/3 whitespace-nowrap tabular-nums": a third each, as the other columns.`)
})

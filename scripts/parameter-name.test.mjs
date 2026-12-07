// The merchant page's MVP requirement (owner, 2026-12-07): Violated Parameters shows each parameter's name, not only its
// code, and Merchant Information labels the risk level "Mastercard Risk Level". A rework had kept the name in a tooltip
// and dropped the risk level row.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")

test("Violated Parameters shows each parameter's name", () => {
  const src = read("src/components/titan/alert-activity.tsx")
  const body = src.slice(src.indexOf("export function ViolatedParameters"), src.indexOf("export function", src.indexOf("export function ViolatedParameters") + 1))
  assert.match(body, /<ParameterCode code=\{p\.code\} named \/>/,
    "In ViolatedParameters, render the parameter cell as <ParameterCode code={p.code} named />: the requirement is to show the parameter's name, not only its code.")
})

test("ParameterCode's named option puts the name in the row", () => {
  const src = read("src/components/titan/parameter-help.tsx")
  assert.match(src, /const name = named \? nameOf\(code\) : undefined/,
    "Keep ParameterCode's `named` option reading the name with nameOf(code), so Violated Parameters shows it after the code.")
})

test("Merchant Information labels the risk level Mastercard Risk Level", () => {
  const src = read("src/components/titan/merchant-info-card.tsx")
  assert.match(src, /<DetailRow label="Mastercard Risk Level">\{mcBand\(merchant\.mcScore\)\}<\/DetailRow>/,
    'Keep a Risk Profile row <DetailRow label="Mastercard Risk Level">{mcBand(merchant.mcScore)}</DetailRow>: the requirement names it Mastercard Risk Level, not Risk Level, and does not drop it.')
  assert.doesNotMatch(src, /label="Risk Level"/, 'Label the row "Mastercard Risk Level", not "Risk Level", so it is not taken for VisionWeb\'s.')
})

test("Violated Parameters gives the parameter half the width and each date a quarter", () => {
  const src = read("src/components/titan/alert-activity.tsx")
  const body = src.slice(src.indexOf("export function ViolatedParameters"), src.indexOf("export function", src.indexOf("export function ViolatedParameters") + 1))
  assert.match(body, /header: "Parameter",\s*meta: \{ cellClassName: "w-1\/2" \}/,
    'Give the Parameter column cellClassName "w-1/2": its name runs long, so it takes half the table.')
  for (const header of ["Alert Date", "History Date"])
    assert.match(body, new RegExp(`header: "${header}",\\s*meta: \\{ cellClassName: "w-1/4 whitespace-nowrap tabular-nums" \\}`),
      `Give the ${header} column cellClassName "w-1/4 whitespace-nowrap tabular-nums": a quarter each, not hugged to the far right and not an equal third.`)
})

// The merchant page's MVP requirement (owner, 2026-12-07): Merchant Information labels the risk level "Mastercard Risk
// Level". Every parameter follows the parameter pattern (owner, 2026-12-18, from the MVP change requests): its code, a
// middle dot and its name as text, then a help mark whose tooltip holds its definition, as the code alone means nothing to most users.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")

test("ParameterCode shows code · name, then the help mark", () => {
  const src = read("src/components/titan/parameter-help.tsx")
  assert.match(src, /name \? `\$\{code\} · \$\{name\}` : code/,
    'parameterLabel writes a parameter as "code · name", as VisionWeb\'s parameters read (owner, 2026-12-18).')
  assert.match(src, /<span>\{parameterLabel\(code\)\}<\/span>\s*<ParameterHelp code=\{code\} \/>/,
    "ParameterCode renders parameterLabel(code), then <ParameterHelp code={code} />.")
})

test("Parameter filters list each option as code · name", () => {
  const src = read("src/components/titan/alert-grid.tsx")
  assert.doesNotMatch(src, /options: (\[\.\.\.)?choices\(PARAM_ORDER\)/,
    "Give parameter filters paramChoices(PARAM_ORDER), so P#C options read \"P#C2 · MC Score Increase vs. Baseline\", not the code alone.")
})

test("Merchant Information labels the risk level Mastercard Risk Level", () => {
  const src = read("src/components/titan/merchant-info-card.tsx")
  assert.match(src, /<DetailRow label="Mastercard Risk Level">\{mcBand\(merchant\.mcScore\)\}<\/DetailRow>/,
    'Keep a Risk Profile row <DetailRow label="Mastercard Risk Level">{mcBand(merchant.mcScore)}</DetailRow>: the requirement names it Mastercard Risk Level, not Risk Level, and does not drop it.')
  assert.doesNotMatch(src, /label="Risk Level"/, 'Label the row "Mastercard Risk Level", not "Risk Level", so it is not taken for VisionWeb\'s.')
})

// One row per alert (owner, 2026-12-18): its parameters are the count button that opens DQ Details on that alert, at
// its own time, where each shows code · name.
test("Parameter Violation History opens each alert's parameters in DQ Details", () => {
  const src = read("src/components/titan/violation-history.tsx")
  assert.match(src, /<DqDetailsLink[\s\S]*?view=\{\{ codes: r\.parameters\.map\(\(p\) => p\.code\), when: r\.alertedOn, kind: r\.kind \}\}/, "Show an alert's parameters as DqDetailsLink, opening DQ Details at the alert's own time.")
})

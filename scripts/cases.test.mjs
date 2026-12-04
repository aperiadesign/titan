// The case rules (src/lib/cases.ts): who edits a case in Titan, and what the case form requires, by VisionWeb's settings.
// Node runs the TypeScript as it is: cases.ts imports nothing but types.

import { test } from "node:test"
import assert from "node:assert/strict"

import { CASE_GROUPS, CASE_RULES, canEditCase, caseActivity, caseIssues, caseLog, isOpenCase, isRequired, newCaseDraft } from "../src/lib/cases.ts"

test("only the person who opened a case edits it", () => {
  assert.equal(canEditCase({ createdBy: "Dana Ruiz" }, "Dana Ruiz"), true)
  assert.equal(canEditCase({ createdBy: "Marcus Lee" }, "Dana Ruiz"), false,
    "Open a case someone else opened read-only: only its opener edits it in Titan (canEditCase)")
})

test("an empty case is refused on every field VisionWeb requires, and nothing else", () => {
  const refused = caseIssues(newCaseDraft("Dana Ruiz")).map((i) => i.path[0]).sort()
  const required = Object.entries(CASE_RULES).filter(([k, on]) => on && k !== "commentToUpdate").map(([k]) => k).sort()
  assert.deepEqual(refused, required,
    "The case form checks exactly the fields CASE_RULES requires: change CASE_RULES, not the check")
})

test("a filled case saves", () => {
  const draft = {
    ...newCaseDraft("Dana Ruiz"),
    title: "Keyed spike",
    priority: "High",
    ownershipGroup: "Risk Analysts",
    issues: ["Keyed Transactions"],
    actions: ["Review Transactions"],
  }
  assert.deepEqual(caseIssues(draft), [])
})

test("each refusal follows the message templates", () => {
  for (const { message } of caseIssues(newCaseDraft("Dana Ruiz"))) {
    assert.match(message, /^(Enter|Pick) (a|an|at least one) [a-z ]+\.$/,
      `"${message}": write "Enter a <field>." or "Pick a <field>." (ds5 Errors and Validation)`)
  }
})

test("a field reads (Optional) exactly when VisionWeb does not require it", () => {
  assert.equal(isRequired("title"), true)
  assert.equal(isRequired("assignee"), false)
  assert.equal(isRequired("outcome"), false, "Titan never closes a case, so Outcome is optional here")
})

test("Open Cases counts every case still being worked, and never a closed one", () => {
  const open = CASE_GROUPS.filter((group) => isOpenCase({ status: { group } }))
  assert.deepEqual(open, ["Open", "On Hold", "Reopened"],
    "Count Open, On Hold and Reopened as open (isOpenCase); a Closed case is history")
})

test("a case's Activity Log lists its entries in the merchant's log, newest first, worded for the case, and nothing from other cases", () => {
  const c = {
    id: "1", title: "T", createdBy: "Dana Ruiz", createdAt: "10/28/2026 06:45 PM",
    comments: [{ id: "c1", author: "Dana Ruiz", dateTime: "10/29/2026 09:00 AM", body: "<p>x</p>" }],
  }
  const merchantLog = [
    { id: "a4", dateTime: "10/30/2026 03:00 PM", actor: "Dana Ruiz", action: "added comment to case 1.", caseAction: "added comment.", caseId: "1" },
    { id: "a3", dateTime: "10/30/2026 02:00 PM", actor: "Dana Ruiz", action: "edited case 2.", caseAction: "edited case.", caseId: "2" },
    { id: "a2", dateTime: "10/30/2026 01:00 PM", actor: "Dana Ruiz", action: "edited case 1.", caseAction: "edited case.", caseId: "1" },
    ...caseActivity(c),
  ]
  assert.deepEqual(caseLog(c, merchantLog).map((a) => a.action), ["added comment.", "edited case.", "added comment.", "opened case."],
    "List only this case's entries, in the case's words (caseLog)")
  assert.equal(caseLog(c, merchantLog).some((a) => a.detail), false, "Leave out the title the case already shows")
})

test("a starting case's opening and comments go in the merchant's log by case ID, as VisionWeb's", () => {
  const c = {
    id: "7", title: "T", createdBy: "A", createdAt: "10/28/2026 06:45 PM",
    comments: [{ id: "c1", author: "B", dateTime: "10/29/2026 09:00 AM", body: "" }],
  }
  assert.deepEqual(caseActivity(c).map((a) => [a.actor, a.action, a.source]), [
    ["B", "added comment to case 7.", "VisionWeb"],
    ["A", "opened case 7.", "VisionWeb"],
  ])
})

test("the Activity Log sorts 12 PM after 11 AM and 12 AM first", () => {
  const c = {
    id: "1", title: "T", createdBy: "A", createdAt: "10/28/2026 12:05 AM",
    comments: [
      { id: "c1", author: "A", dateTime: "10/28/2026 11:00 AM", body: "" },
      { id: "c2", author: "A", dateTime: "10/28/2026 12:30 PM", body: "" },
    ],
  }
  assert.deepEqual(caseLog(c, caseActivity(c)).map((a) => a.dateTime), ["10/28/2026 12:30 PM", "10/28/2026 11:00 AM", "10/28/2026 12:05 AM"])
})

test("a comment written with the case, on the same minute, lists above its opening", () => {
  const c = {
    id: "1", title: "T", createdBy: "A", createdAt: "10/28/2026 06:45 PM",
    comments: [{ id: "c1", author: "A", dateTime: "10/28/2026 06:45 PM", body: "" }],
  }
  assert.deepEqual(caseLog(c, caseActivity(c)).map((a) => a.action), ["added comment.", "opened case."],
    "On a tie, list the later event first")
})

test("Titan never sets a case's Status: VisionWeb owns it", async () => {
  const { draftOf } = await import("../src/lib/cases.ts")
  const c = {
    id: "1", mid: "m", title: "T", priority: "High", ownershipGroup: "G", assignee: "", followUp: "", issues: [], actions: [],
    outcome: "", status: { group: "Open" }, createdBy: "A", createdAt: "", updatedAt: "", comments: [],
  }
  assert.equal("status" in draftOf(c), false,
    "Leave Status out of a case's draft (draftOf): Titan shows a case's Status and only VisionWeb changes it")
  const { readFileSync } = await import("node:fs")
  const form = readFileSync(new URL("../src/components/titan/merchant-cases.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(form, /FieldLabel[^>]*>\s*Status\s*</,
    "Take the Status field out of Add Case and Edit Case: a case's Status is VisionWeb's, shown on the case, never edited in Titan")
})

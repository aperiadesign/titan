// The case rules (src/lib/cases.ts): who edits a case in Titan, and what the case form requires, by VisionWeb's settings.
// Node runs the TypeScript as it is: cases.ts imports nothing but types.

import { test } from "node:test"
import assert from "node:assert/strict"

import { CASE_GROUPS, CASE_RULES, canEditCase, caseIssues, caseLog, isOpenCase, isRequired, newCaseDraft } from "../src/lib/cases.ts"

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

test("a case's Activity Log lists its opening, comments and Titan edits, newest first, and nothing from other cases", () => {
  const c = {
    id: "1", createdBy: "Dana Ruiz", createdAt: "10/28/2026 06:45 PM",
    comments: [{ id: "c1", author: "Dana Ruiz", dateTime: "10/29/2026 09:00 AM", body: "<p>x</p>" }],
  }
  const merchantLog = [
    { id: "a2", dateTime: "10/30/2026 01:00 PM", actor: "Dana Ruiz", action: "edited case 1.", caseId: "1" },
    { id: "a3", dateTime: "10/30/2026 02:00 PM", actor: "Dana Ruiz", action: "edited case 2.", caseId: "2" },
    { id: "a4", dateTime: "10/30/2026 03:00 PM", actor: "Dana Ruiz", action: "commented on case 1.", caseId: "1" },
  ]
  assert.deepEqual(caseLog(c, merchantLog).map((a) => a.action), ["edited the case.", "added a comment.", "opened the case."],
    "List a comment once, from the case's comments (caseLog), and only this case's edits")
})

test("the Activity Log sorts 12 PM after 11 AM and 12 AM first", () => {
  const c = {
    id: "1", createdBy: "A", createdAt: "10/28/2026 12:05 AM",
    comments: [
      { id: "c1", author: "A", dateTime: "10/28/2026 11:00 AM", body: "" },
      { id: "c2", author: "A", dateTime: "10/28/2026 12:30 PM", body: "" },
    ],
  }
  assert.deepEqual(caseLog(c, []).map((a) => a.dateTime), ["10/28/2026 12:30 PM", "10/28/2026 11:00 AM", "10/28/2026 12:05 AM"])
})

test("a comment written with the case, on the same minute, lists above its opening", () => {
  const c = {
    id: "1", createdBy: "A", createdAt: "10/28/2026 06:45 PM",
    comments: [{ id: "c1", author: "A", dateTime: "10/28/2026 06:45 PM", body: "" }],
  }
  assert.deepEqual(caseLog(c, []).map((a) => a.action), ["added a comment.", "opened the case."],
    "On a tie, list the later event first (caseLog keeps the order it builds in)")
})

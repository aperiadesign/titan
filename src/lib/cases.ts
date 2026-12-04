// Risk cases, as VisionWeb's Case Management keeps them. Titan opens a case and edits the cases its user opened; working a
// case (changing its status, closing it) happens in VisionWeb. No imports but types, so scripts/cases.test.mjs runs it
// as it is.

import type { Activity } from "./data"

/** VisionWeb's Administration settings for cases (Case Mgmt › Administration), as set there. Every required mark and every
 * check on the case form comes from here, so when VisionWeb's settings change, only this changes. */
export const CASE_RULES = {
  /** "Every case must be assigned to an Ownership Group." */
  ownershipGroup: true,
  /** "Every case must have a Priority Level set." */
  priority: true,
  /** "Every case must have an Action." */
  actions: true,
  /** "A comment is required to update a case." */
  commentToUpdate: false,
  // Title and Issues are always required in VisionWeb, whatever Administration says.
  title: true,
  issues: true,
} as const

/** A comment's limit, as VisionWeb's. */
export const COMMENT_MAX = 7000

// VisionWeb's lists (Case Mgmt › List Maintenance), for the Risk type. Sample values until the real lists come from
// VisionWeb.
export const CASE_PRIORITIES = ["Critical", "High", "Medium", "Low"] as const
export const CASE_OWNERSHIP_GROUPS = ["Risk Analysts", "Risk Management", "Underwriting", "Collections"] as const
export const CASE_ISSUES = [
  "Score Increase",
  "Volume Spike",
  "Large Ticket",
  "Keyed Transactions",
  "Foreign Cards",
  "Chargebacks",
  "Refunds",
  "Declines",
  "Off-Hours Activity",
  "MCC Mismatch",
  "Possible Fraud",
] as const
export const CASE_ACTIONS = [
  "Review Transactions",
  "Contact Merchant",
  "Request Documents",
  "Hold Funds",
  "Increase Reserve",
  "Reduce Limits",
  "Escalate to Management",
  "Recommend Termination",
] as const
export const CASE_OUTCOMES = ["No Action Needed", "Merchant Educated", "Reserve Added", "Funds Released", "Account Closed"] as const

/** The people a case can be assigned to: VisionWeb's users, with their team. */
export const CASE_PEOPLE = [
  { name: "Dana Ruiz", team: "Risk Analysts" },
  { name: "Marcus Lee", team: "Risk Analysts" },
  { name: "Priya Shah", team: "Risk Analysts" },
  { name: "Jordan Park", team: "Risk Analysts" },
  { name: "Elena Novak", team: "Risk Management" },
  { name: "Sam Okafor", team: "Underwriting" },
] as const

/** A case's status: its group, and a status inside it when it has one, as VisionWeb's Statuses list sets them for Risk:
 * Open holds Assigned and Waiting on Merchant, On Hold holds Management Review. A case opened in Titan starts at Risk's
 * default, Open; its opener changes it in Titan, anyone else in VisionWeb. */
export const CASE_GROUPS = ["Open", "On Hold", "Reopened", "Closed"] as const
export type CaseGroup = (typeof CASE_GROUPS)[number]
export interface CaseStatus {
  group: CaseGroup
  status?: string
}

/** Every status a case can have, in VisionWeb's order: each group, then the statuses inside it. */
export const CASE_STATUSES: CaseStatus[] = [
  { group: "Open" },
  { group: "Open", status: "Assigned" },
  { group: "Open", status: "Waiting on Merchant" },
  { group: "On Hold" },
  { group: "On Hold", status: "Management Review" },
  { group: "Reopened" },
  { group: "Closed" },
]

/** A status as VisionWeb names it: its group, then the status inside it, "Open · Waiting on Merchant". */
export const statusLabel = (s: CaseStatus) => (s.status ? `${s.group} · ${s.status}` : s.group)

export interface CaseComment {
  id: string
  author: string
  dateTime: string
  /** HTML, as VisionWeb stores it. Shown only through RichTextView, which cleans it. */
  body: string
}

/** What the case form edits. */
export interface CaseDraft {
  title: string
  priority: string
  ownershipGroup: string
  assignee: string
  /** YYYY-MM-DD, or "" for none. */
  followUp: string
  issues: string[]
  actions: string[]
  outcome: string
  /** A new comment, as HTML, added to the case's comments when it saves. */
  comment: string
  /** Its status, when editing a case; a new case starts Open. */
  status?: CaseStatus
}

export interface RiskCase extends Omit<CaseDraft, "comment" | "status"> {
  id: string
  mid: string
  status: CaseStatus
  createdBy: string
  createdAt: string
  updatedAt: string
  comments: CaseComment[]
}

/** What saving a case changes, as entries for its merchant's Activity Log: Status and Assigned To each by name, from
 * the old value to the new, as Work Status is; any other field as one edit. Oldest first, the order they are logged in. */
export function caseChanges(before: RiskCase, patch: Partial<Omit<CaseDraft, "comment">>): Omit<Activity, "id" | "dateTime">[] {
  const id = before.id
  const out: Omit<Activity, "id" | "dateTime">[] = []
  const { status, assignee, ...rest } = patch
  const edited = (Object.keys(rest) as (keyof typeof rest)[]).some((k) => JSON.stringify(rest[k]) !== JSON.stringify(before[k]))
  if (edited) out.push({ action: `edited case ${id}.`, caseAction: "edited case.", caseId: id })
  if (status && statusLabel(status) !== statusLabel(before.status))
    out.push({ action: `changed Status of case ${id}`, caseAction: "changed Status", change: { from: statusLabel(before.status), to: statusLabel(status) }, caseId: id })
  if (assignee !== undefined && assignee !== before.assignee)
    out.push({ action: `changed Assigned To of case ${id}`, caseAction: "changed Assigned To", change: { from: before.assignee || "—", to: assignee || "—" }, caseId: id })
  return out
}

/** A case still being worked: Open, On Hold or Reopened. A Closed case is history. */
export const isOpenCase = (c: Pick<RiskCase, "status">) => c.status.group !== "Closed"

/** Only the person who opened a case edits it in Titan. Everyone else reads it, and works it in VisionWeb. */
export const canEditCase = (c: Pick<RiskCase, "createdBy">, user: string) => c.createdBy === user

/** What the form says for each field it refuses, by CASE_RULES. Empty when the case can save. */
export function caseIssues(d: CaseDraft): { path: (keyof CaseDraft)[]; message: string }[] {
  const issues: { path: (keyof CaseDraft)[]; message: string }[] = []
  const need = (on: boolean, empty: boolean, field: keyof CaseDraft, message: string) => {
    if (on && empty) issues.push({ path: [field], message })
  }
  need(CASE_RULES.title, !d.title.trim(), "title", "Enter a title.")
  need(CASE_RULES.priority, !d.priority, "priority", "Pick a priority.")
  need(CASE_RULES.ownershipGroup, !d.ownershipGroup, "ownershipGroup", "Pick an ownership group.")
  need(CASE_RULES.issues, d.issues.length === 0, "issues", "Pick at least one issue.")
  need(CASE_RULES.actions, d.actions.length === 0, "actions", "Pick at least one action.")
  return issues
}

/** Whether a field is required, for its label: a field CASE_RULES does not require reads "(Optional)". */
export const isRequired = (field: keyof CaseDraft) =>
  field in CASE_RULES ? Boolean(CASE_RULES[field as keyof typeof CASE_RULES]) : false

/** A new case's form: the opener as its assignee, as VisionWeb does. */
export const newCaseDraft = (user: string): CaseDraft => ({
  title: "",
  priority: "",
  ownershipGroup: "",
  assignee: user,
  followUp: "",
  issues: [],
  actions: [],
  outcome: "",
  comment: "",
})

export const draftOf = (c: RiskCase): CaseDraft => ({
  title: c.title,
  priority: c.priority,
  ownershipGroup: c.ownershipGroup,
  assignee: c.assignee,
  followUp: c.followUp,
  issues: [...c.issues],
  actions: [...c.actions],
  outcome: c.outcome,
  comment: "",
  status: { ...c.status },
})

/** Merchants' cases, newest first: one Dana Ruiz opened in Titan (she edits it), one Marcus Lee opened (read only to her),
 * one VisionWeb reopened, and one it closed: a case in each status group. */
export const INITIAL_CASES: Record<string, RiskCase[]> = {
  "492001837716": [
    {
      id: "104882",
      mid: "492001837716",
      title: "Keyed volume spike after MC score jump",
      status: { group: "Open", status: "Waiting on Merchant" },
      priority: "High",
      ownershipGroup: "Risk Analysts",
      assignee: "Dana Ruiz",
      followUp: "2026-10-30",
      issues: ["Score Increase", "Keyed Transactions"],
      actions: ["Review Transactions", "Contact Merchant"],
      outcome: "",
      createdBy: "Dana Ruiz",
      createdAt: "10/28/2026 06:45 PM",
      updatedAt: "10/28/2026 06:45 PM",
      comments: [
        {
          id: "c1",
          author: "Dana Ruiz",
          dateTime: "10/28/2026 06:45 PM",
          body: "<p>74% of today's amount keyed, against 12% over the last 90 days. Asking the merchant why.</p>",
        },
        // A long comment with every format the editor has, so how one reads can be checked: bold, italic, underline,
        // both kinds of list, a list item with formatting, several paragraphs, and an amount, a date and an ID.
        {
          id: "c2",
          author: "Dana Ruiz",
          dateTime: "10/30/2026 11:20 AM",
          body: [
            "<p><strong>Merchant call, 10/30.</strong> Spoke with the owner, Maria Chen, about the keyed volume since 10/26.</p>",
            "<p>What she told us:</p>",
            "<ul>",
            "<li><p>They opened a <em>phone order</em> line on 10/25 for catering, so staff now key cards that customers read out.</p></li>",
            "<li><p>Catering orders run <strong>$400 to $1,800</strong>, against a usual dine-in ticket of about $45.</p></li>",
            "<li><p>No new terminals; the same two terminals take both card-present and keyed sales.</p></li>",
            "</ul>",
            "<p>What I checked against the transactions:</p>",
            "<ol>",
            "<li><p>Keyed sales since 10/26: <strong>62 of 141</strong>, $21,377.15 of $27,450.00.</p></li>",
            "<li><p>Keyed cards by country: 58 US, <u>4 Mexico</u>. The Mexico cards are all under $500 and spread over three days.</p></li>",
            "<li><p>Refunds since 10/26: none. Chargebacks: none yet, but it is <em>too early</em> to rule them out.</p></li>",
            "</ol>",
            "<p><u>Next steps</u></p>",
            "<ul>",
            "<li><p>Asked for <strong>three catering invoices</strong> with customer names, due <strong>11/03</strong>.</p></li>",
            "<li><p>Follow-up set for 10/30; moving it to 11/04 once the invoices arrive.</p></li>",
            "<li><p>If the invoices don't match, raise reserve to 10% and refer to Underwriting (case 104882).</p></li>",
            "</ul>",
            "<p><em>Risk for now: medium. The story fits the pattern, but the Mexico cards need a second look.</em></p>",
          ].join(""),
        },
      ],
    },
    {
      id: "103117",
      mid: "492001837716",
      title: "Foreign card declines",
      status: { group: "On Hold", status: "Management Review" },
      priority: "Medium",
      ownershipGroup: "Risk Analysts",
      assignee: "Marcus Lee",
      followUp: "2026-11-04",
      issues: ["Foreign Cards", "Declines"],
      actions: ["Request Documents"],
      outcome: "",
      createdBy: "Marcus Lee",
      createdAt: "10/14/2026 10:02 AM",
      updatedAt: "10/21/2026 03:40 PM",
      comments: [
        { id: "c1", author: "Marcus Lee", dateTime: "10/14/2026 10:02 AM", body: "<p>Declines on foreign cards tripled this week.</p>" },
        {
          id: "c2",
          author: "Marcus Lee",
          dateTime: "10/21/2026 03:40 PM",
          body:
            // Written in VisionWeb's editor: its color is dropped when Titan shows it, its bold and list kept.
            "<div>Sent a request for the merchant's <b>sales channels</b>:</div><ul><li>Website and marketplaces</li><li>Phone orders</li></ul><div><span style=\"color:#c00000\">Follow up by 11/04.</span></div>",
        },
      ],
    },
    {
      id: "099204",
      mid: "492001837716",
      title: "Refund pattern after holiday sales",
      status: { group: "Reopened" },
      priority: "Medium",
      ownershipGroup: "Risk Management",
      assignee: "Elena Novak",
      followUp: "2026-11-02",
      issues: ["Refunds"],
      actions: ["Review Transactions"],
      outcome: "",
      createdBy: "Elena Novak",
      createdAt: "09/10/2026 02:30 PM",
      updatedAt: "10/26/2026 09:05 AM",
      comments: [
        { id: "c1", author: "Elena Novak", dateTime: "10/26/2026 09:05 AM", body: "<p>Refunds rose again in October. Reopening.</p>" },
      ],
    },
    {
      id: "097310",
      mid: "492001837716",
      title: "Chargeback review",
      status: { group: "Closed" },
      priority: "Low",
      ownershipGroup: "Risk Management",
      assignee: "Marcus Lee",
      followUp: "",
      issues: ["Chargebacks"],
      actions: ["Review Transactions"],
      outcome: "No Action Needed",
      createdBy: "Marcus Lee",
      createdAt: "08/26/2026 09:15 AM",
      updatedAt: "09/02/2026 11:20 AM",
      comments: [],
    },
  ],
}

/** A "MM/DD/YYYY hh:mm AM" date and time as a number to sort by. */
const timeOf = (dateTime: string) => {
  const m = dateTime.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}) (AM|PM)$/)
  if (!m) return 0
  const [, mo, d, y, h, mi, ap] = m
  const hour = (Number(h) % 12) + (ap === "PM" ? 12 : 0)
  return new Date(Number(y), Number(mo) - 1, Number(d), hour, Number(mi)).getTime()
}

/**
 * A case's entries in its merchant's Activity Log, for a case Titan starts with: its opening and each comment, by case ID,
 * as VisionWeb's (Titan's own are logged as they happen). Newest first; on the same minute, a comment above the opening
 * it was written with.
 */
export function caseActivity(c: RiskCase): Activity[] {
  const entries: Activity[] = [
    { id: `cs-${c.id}-opened`, dateTime: c.createdAt, actor: c.createdBy, source: "VisionWeb", caseId: c.id, action: `opened case ${c.id}.`, caseAction: "opened case.", detail: c.title },
    ...c.comments.map((m): Activity => ({
      id: `cs-${c.id}-${m.id}`, dateTime: m.dateTime, actor: m.author, source: "VisionWeb", caseId: c.id,
      action: `added comment to case ${c.id}.`, caseAction: "added comment.",
    })),
  ]
  return newestFirst(entries)
}

/** Newest first; on the same minute, the later in the list (built oldest first) above. */
const newestFirst = (entries: Activity[]) =>
  entries
    .map((entry, at) => ({ entry, at }))
    .sort((x, y) => timeOf(y.entry.dateTime) - timeOf(x.entry.dateTime) || y.at - x.at)
    .map(({ entry }) => entry)

/**
 * A case's own Activity Log, newest first: its entries in the merchant's log (opened, each comment, each edit in Titan),
 * worded for the case, without its ID, and without the title the case already shows. VisionWeb's own changes, such as a
 * status set there, are not known to Titan yet.
 */
export function caseLog(c: Pick<RiskCase, "id">, merchantLog: Activity[]): Activity[] {
  // The merchant's log is newest first: reversed, it is built oldest first, so a tie keeps its order.
  return newestFirst(
    merchantLog
      .filter((a) => a.caseId === c.id)
      .reverse()
      .map(({ caseAction, ...a }) => ({ ...a, action: caseAction ?? a.action, detail: undefined }))
  )
}

"use client"

import * as React from "react"
import {
  CURRENT_USER,
  INITIAL_NOTES,
  initialActivity,
  statusChange,
  ALERTS,
  getMerchant,
  formatDateTime,
  formatTime,
  minutesOf,
  type Activity,
  type Note,
  type WorkState,
  type WorkStatus,
} from "./data"
import { defaultColumnSettings, type SavedView, type ViewScope } from "./columns"
import { INITIAL_CASES, caseChanges, type CaseDraft, type RiskCase } from "./cases"
import { isBlank } from "./rich-text"

type AlertStatus = WorkState

/** Least-worked first: a merchant is Unworked while any queue is, WIP while any is in progress, then Worked. */
const STATUS_ORDER: WorkStatus[] = ["unworked", "wip", "worked"]

/** The merchant's work: the least-worked of its Mastercard alerts, with that alert's dispositions and assignee. */
function merchantWorkOf(statuses: Record<string, AlertStatus>, mid: string): WorkState {
  const own = ALERTS.filter((a) => a.mid === mid).map((a) => statuses[a.id])
  for (const st of STATUS_ORDER) {
    const w = own.find((o) => o.status === st)
    if (w) return w
  }
  return { status: "unworked" }
}

interface ViewState {
  views: SavedView[]
  activeId: string
  defaultId: string
}

interface TitanState {
  reportDate: Date
  setReportDate: (d: Date) => void

  /** Whether the user sees full account numbers, as their VisionWeb role allows (the doc's change requests). The demo
   *  switches it from the account menu, to show both (owner, 2026-12-21); masked as it opens. */
  fullAccountNumbers: boolean
  setFullAccountNumbers: (on: boolean) => void

  /** Work status per Mastercard alert, keyed by alert id: what the merchant's work covered when it came in. */
  statuses: Record<string, AlertStatus>
  /** The merchant's status: the least-worked of its alerts (all the same, once the merchant is worked). */
  merchantStatus: (mid: string) => WorkStatus
  /** The merchant's Mastercard work: its status, with the dispositions and the assignee of the alert that sets it. */
  merchantWork: (mid: string) => WorkState
  /**
   * The merchant's work, on every Mastercard alert it has in today's cycles so far, in every queue, as one decision.
   * VisionWeb alerts keep VisionWeb's status (worked there), and an alert that comes in later starts Unworked.
   *
   * Work Merchant locks it to you, in WIP, so no one else changes it; Unlock Merchant releases it to Unworked (also a
   * reworked one, whose dispositions go); Disposition, while you hold it, gives it one or more dispositions, and it is
   * Worked.
   */
  lockMerchant: (mid: string) => void
  unlockMerchant: (mid: string) => void
  submitDisposition: (mid: string, dispositions: string[]) => void

  viewState: Record<ViewScope, ViewState>
  setActiveView: (scope: ViewScope, id: string) => void
  saveView: (scope: ViewScope, view: SavedView, makeDefault: boolean) => void
  deleteView: (scope: ViewScope, id: string) => void

  notes: Record<string, Note[]>
  /** Add a note to the merchant; from Mark Work it carries the status change and its queue. */
  addNote: (mid: string, body: string, extra?: { change?: string; queueId?: string }) => void
  updateNote: (mid: string, id: string, body: string) => void
  deleteNote: (mid: string, id: string) => void

  /** Each merchant's Activity Log, newest first: its alerts, and every change to its work made here. */
  activity: Record<string, Activity[]>

  /** Each merchant's risk cases, newest first. */
  cases: Record<string, RiskCase[]>
  /** Opens a case on the merchant, as Open, and returns its id. */
  openCase: (mid: string, draft: CaseDraft) => string
  /** Saves the opener's changes to a case; a comment typed with them is added to its comments. */
  updateCase: (mid: string, id: string, draft: CaseDraft) => void
  /** Adds a comment to a case, from its pane. Comments never change once added, as in VisionWeb. */
  addCaseComment: (mid: string, id: string, body: string) => void
  /** Deletes a case, made here or in VisionWeb, as the user's VisionWeb case permissions allow (canDeleteCase). */
  deleteCase: (mid: string, id: string) => void
  /** The case open in the pane beside its merchant's page, if any. */

  /** The merchant and the detection queue whose DQ Details are open: the parameters that queue alerted on. */
  dqMid: string | null
  dqQueueId: string | null
  /** Which of its parameters, and which alert, when DQ Details opens from one cycle or one past alert. */
  dqView: DqView | null
  openDqDetails: (mid: string, queueId: string, view?: DqView) => void
  closeDqDetails: () => void
}


/**
 * DQ Details for part of a queue's alert: only these parameters, and the alert's own time and kind, such as one cycle
 * today or one parameter in Alert History. Without it, DQ Details shows the queue's whole alert on the Report Date.
 */
export interface DqView {
  codes?: readonly string[]
  /** The alert's date and time, as the row shows it. */
  when?: string
  kind?: "Alert" | "Re-Alert"
}

const TitanContext = React.createContext<TitanState | null>(null)

function initialViews(scope: ViewScope): ViewState {
  return {
    views: [
      { id: "my-view", name: "My View", columns: defaultColumnSettings(scope) },
      { id: "default-view", name: "Default view", columns: defaultColumnSettings(scope) },
      {
        id: "high-score-focus",
        name: "High score focus",
        columns: defaultColumnSettings(scope, ["mcc", "queueName", "mcScore", "mcBand", "scoreDelta", "newHigh", "mcHighToday", "mcScore24hAvg", "netAmount"]),
      },
    ],
    activeId: "my-view",
    defaultId: "my-view",
  }
}

export function TitanProvider({ children }: { children: React.ReactNode }) {
  const [reportDate, setReportDate] = React.useState(() => new Date(2026, 9, 28))
  const [fullAccountNumbers, setFullAccountNumbers] = React.useState(false)
  const [statuses, setStatuses] = React.useState<Record<string, AlertStatus>>(() =>
    Object.fromEntries(
      ALERTS.map((a) => {
        const m = getMerchant(a.mid)!
        // The demo's opening work covers the merchant's alerts up to when it was done; a later one starts Unworked.
        const work = m.initialWork
        return [a.id, work.at && minutesOf(a.time) > minutesOf(work.at) ? { status: "unworked" as const } : work]
      })
    )
  )
  const [viewState, setViewState] = React.useState<Record<ViewScope, ViewState>>(() => ({
    queue: initialViews("queue"),
    merchant: initialViews("merchant"),
  }))
  const [notes, setNotes] = React.useState(INITIAL_NOTES)
  const [cases, setCases] = React.useState(INITIAL_CASES)
  const [activity, setActivity] = React.useState(initialActivity)
  // A count, not the clock, keeps ids apart: Set Disposition with a note logs two lines in the same millisecond.
  const logCount = React.useRef(0)
  const log = (mid: string, entry: Omit<Activity, "id" | "dateTime" | "actor" | "source">) => {
    const id = `ac-${++logCount.current}`
    setActivity((p) => ({
      ...p,
      [mid]: [{ id, dateTime: formatDateTime(new Date()), actor: CURRENT_USER.name, source: "Titan", ...entry }, ...(p[mid] ?? [])],
    }))
  }
  // Every alert so far today on the Report Date: in this demo, all the merchant's Mastercard alerts.
  const setWork = (mid: string, next: AlertStatus) =>
    setStatuses((prev) => ({ ...prev, ...Object.fromEntries(ALERTS.filter((a) => a.mid === mid).map((a) => [a.id, next])) }))
  const [dqMid, setDqMid] = React.useState<string | null>(null)
  const [dqQueueId, setDqQueueId] = React.useState<string | null>(null)
  const [dqView, setDqView] = React.useState<DqView | null>(null)

  const value = React.useMemo<TitanState>(
    () => ({
      reportDate,
      setReportDate,
      fullAccountNumbers,
      setFullAccountNumbers,
      statuses,
      merchantStatus: (mid) => merchantWorkOf(statuses, mid).status,
      merchantWork: (mid) => merchantWorkOf(statuses, mid),
      lockMerchant: (mid) => {
        // From Unworked, or from Worked for Rework Merchant.
        log(mid, statusChange(merchantWorkOf(statuses, mid).status, "wip"))
        setWork(mid, { status: "wip", assignee: CURRENT_USER.name, at: formatTime(new Date()) })
      },
      unlockMerchant: (mid) => {
        setWork(mid, { status: "unworked" })
        log(mid, statusChange("wip", "unworked"))
      },
      submitDisposition: (mid, dispositions) => {
        setWork(mid, { status: "worked", dispositions, assignee: CURRENT_USER.name, at: formatTime(new Date()) })
        log(mid, { ...statusChange("wip", "worked"), detail: dispositions.join(", ") })
      },
      viewState,
      setActiveView: (scope, id) => setViewState((p) => ({ ...p, [scope]: { ...p[scope], activeId: id } })),
      saveView: (scope, view, makeDefault) =>
        setViewState((p) => {
          const s = p[scope]
          const exists = s.views.some((v) => v.id === view.id)
          const views = exists ? s.views.map((v) => (v.id === view.id ? view : v)) : [...s.views, view]
          return {
            ...p,
            [scope]: {
              views,
              activeId: view.id,
              defaultId: makeDefault ? view.id : s.defaultId === view.id ? "default-view" : s.defaultId,
            },
          }
        }),
      deleteView: (scope, id) =>
        setViewState((p) => {
          const s = p[scope]
          const views = s.views.filter((v) => v.id !== id)
          const fallback = views[0]?.id ?? ""
          return {
            ...p,
            [scope]: {
              views,
              activeId: s.activeId === id ? (s.defaultId !== id ? s.defaultId : fallback) : s.activeId,
              defaultId: s.defaultId === id ? fallback : s.defaultId,
            },
          }
        }),
      activity,
      notes,
      addNote: (mid, body, extra) => {
        log(mid, { action: "added note." })
        setNotes((p) => ({
          ...p,
          [mid]: [
            {
              id: `n-${Date.now()}`,
              author: CURRENT_USER.name,
              dateTime: formatDateTime(new Date()),
              body,
              source: "Titan",
              ...extra,
            },
            ...(p[mid] ?? []),
          ],
        }))
      },
      updateNote: (mid, id, body) => {
        log(mid, { action: "edited note." })
        setNotes((p) => ({ ...p, [mid]: (p[mid] ?? []).map((n) => (n.id === id ? { ...n, body } : n)) }))
      },
      deleteNote: (mid, id) => {
        const gone = (notes[mid] ?? []).find((n) => n.id === id)
        log(mid, { action: "deleted note.", detail: gone?.body })
        setNotes((p) => ({ ...p, [mid]: (p[mid] ?? []).filter((n) => n.id !== id) }))
      },
      cases,
      openCase: (mid, { comment, ...fields }) => {
        const now = formatDateTime(new Date())
        // VisionWeb numbers cases; the demo counts on from the highest.
        const id = String(Math.max(105000, ...Object.values(cases).flat().map((c) => Number(c.id))) + 1)
        const opened: RiskCase = {
          ...fields,
          id,
          mid,
          status: { group: "Open" },
          createdBy: CURRENT_USER.name,
          createdAt: now,
          updatedAt: now,
          comments: isBlank(comment) ? [] : [{ id: "c1", author: CURRENT_USER.name, dateTime: now, body: comment }],
        }
        log(mid, { action: `opened case ${id}.`, caseAction: "opened case.", detail: fields.title, caseId: id })
        // A comment written with it is its own entry, after the opening.
        if (!isBlank(comment)) log(mid, { action: `added comment to case ${id}.`, caseAction: "added comment.", caseId: id })
        setCases((p) => ({ ...p, [mid]: [opened, ...(p[mid] ?? [])] }))
        return id
      },
      updateCase: (mid, id, { comment, ...fields }) => {
        const before = (cases[mid] ?? []).find((c) => c.id === id)
        if (!before) return
        const now = formatDateTime(new Date())
        for (const entry of caseChanges(before, fields)) log(mid, entry)
        // A comment written with the edit is its own entry, after it.
        if (!isBlank(comment)) log(mid, { action: `added comment to case ${id}.`, caseAction: "added comment.", caseId: id })
        setCases((p) => ({
          ...p,
          [mid]: (p[mid] ?? []).map((c) =>
            c.id !== id
              ? c
              : {
                  ...c,
                  ...fields,
                  updatedAt: now,
                  comments: isBlank(comment)
                    ? c.comments
                    : [...c.comments, { id: `c${c.comments.length + 1}`, author: CURRENT_USER.name, dateTime: now, body: comment }],
                }
          ),
        }))
      },
      deleteCase: (mid, id) => {
        const gone = (cases[mid] ?? []).find((c) => c.id === id)
        log(mid, { action: `deleted case ${id}.`, caseAction: "deleted case.", detail: gone?.title, caseId: id })
        setCases((p) => ({ ...p, [mid]: (p[mid] ?? []).filter((c) => c.id !== id) }))
      },
      addCaseComment: (mid, id, body) => {
        const now = formatDateTime(new Date())
        log(mid, { action: `added comment to case ${id}.`, caseAction: "added comment.", caseId: id })
        setCases((p) => ({
          ...p,
          [mid]: (p[mid] ?? []).map((c) =>
            c.id !== id
              ? c
              : { ...c, updatedAt: now, comments: [...c.comments, { id: `c${c.comments.length + 1}`, author: CURRENT_USER.name, dateTime: now, body }] }
          ),
        }))
      },
      dqMid,
      dqQueueId,
      dqView,
      openDqDetails: (mid, queueId, view) => {
        setDqQueueId(queueId)
        setDqView(view ?? null)
        setDqMid(mid)
      },
      closeDqDetails: () => setDqMid(null),
    }),
    [reportDate, fullAccountNumbers, statuses, viewState, notes, activity, cases, dqMid, dqQueueId, dqView]
  )

  return <TitanContext.Provider value={value}>{children}</TitanContext.Provider>
}

export function useTitan() {
  const ctx = React.useContext(TitanContext)
  if (!ctx) throw new Error("useTitan must be used inside TitanProvider")
  return ctx
}

/** The picked Report Date as Titan writes a day ("10/28/2026"): every screen's "today" reads it, so a past date shows its day. */
export function useReportDay() {
  const { reportDate } = useTitan()
  return formatReportDay(reportDate)
}

export const formatReportDay = (d: Date) =>
  `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`

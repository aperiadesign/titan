"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { merchantHref, queueOfPath } from "@/lib/routes"

import { Button, Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "aperia-ds5"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import {
  DataTableContent,
  DataTablePagination,
  DataTableToolbar,
  RecordLink,
  dataTableSortFields,
  useDataTable,
  type ColumnDef as TableColumn,
  type DataTableFeatures,
} from "aperia-ds5/data-table"
import type { FilterField } from "aperia-ds5/list"
import { cn } from "@/lib/utils"
import {
  PARAM_ORDER,
  alertKind,
  getQueue,
  isWorkable,
  mcBand,
  minutesOf,
  DISPOSITIONS,
  VW_PARAMETERS,
  formatSigned,
  latestReasonCode,
  MC_REASON_CODES,
  MERCHANTS,
  FRAUD_PATTERNS,
  GENUINE_PATTERNS,
  vwActualFor,
  vwAlertsFor,
  type Alert,
  type McBand,
  type Merchant,
  type ParamCode,
  type QueueSource,
  type WorkState,
  type WorkStatus,
} from "@/lib/data"
import { columnById, columnsForScope, lockedColumns, type ColumnDef, type ColumnId, type Row, type ViewScope } from "@/lib/columns"
import { useReportDay, useTitan } from "@/lib/store"
import { CountBadge, McBandBadge, STATUS_LABEL } from "./badges"
import { RowWorkMenu, WorkStatusBadge } from "./work-actions"
import { CountButton, DqDetailsLink, actionsColumn, countOf, reportHref } from "./links"
import { McLogo } from "./mc-logo"
import { SourceLogo, VwLogo } from "./vw-logo"
import { HelpMark, ParameterCode, parameterLabel } from "./parameter-help"
import {
  jumpBreakdown,
  netAmountDeltaBreakdown,
  newHighBreakdown,
  partialHistory,
  scoreDeltaBreakdown,
  type Breakdown,
} from "@/lib/dq-checks"
import { Amount, Signed } from "./numbers"
import { PersonName } from "./person"
import { ReasonPattern } from "./reason-code"
import { aToZ } from "@/lib/filter-order"

export type StatusTab = "all" | WorkStatus

/** A row's violated parameters: its queue's, or every queue's merged in parameter order when the row is the merchant. */
const violatedOf = (row: Row) =>
  row.alerts ? PARAM_ORDER.filter((code) => row.alerts!.some((a) => a.violated.includes(code))) : row.alert.violated

/** A row's VisionWeb parameters: on a VisionWeb queue's alert, the ones that triggered it; elsewhere, every VisionWeb
 * alert on the merchant. */
const vwOf = (row: Row) => row.alert.vwViolated ?? vwAlertsFor(row.merchant.mid)

/** A merchant's alerts from one system's queues: Mastercard's or VisionWeb's. */
type SourceGroup = { source: QueueSource; alerts: Alert[] }

/** A row's alerts by the system whose queue raised them, Mastercard first, each group latest first. */
function bySource(row: Row): SourceGroup[] {
  const alerts = row.alerts ?? [row.alert]
  return (["Mastercard", "VisionWeb"] as const)
    .map((source) => ({ source, alerts: alerts.filter((a) => getQueue(a.queueId)?.source === source) }))
    .filter((g) => g.alerts.length > 0)
}

/** A group's alerted parameters: Mastercard's P#C parameters in parameter order, or VisionWeb's P-codes. */
const groupParams = (g: SourceGroup) =>
  g.source === "Mastercard"
    ? PARAM_ORDER.filter((code) => g.alerts.some((a) => a.violated.includes(code)))
    : [...new Set(g.alerts.flatMap((a) => a.vwViolated ?? []))]

/** Re-Alert only when every alert in the group re-alerted. */
const groupKind = (g: SourceGroup) => (g.alerts.every((a) => alertKind(a) === "Re-Alert") ? "Re-Alert" : "Alert")

/** Every parameter alerted on the row's merchant, Mastercard's then VisionWeb's. */
const allParams = (row: Row) => bySource(row).flatMap(groupParams)

/** An alerted parameter with the merchant's value on it: "P#C2 +48", "P4 68%". */
type ParamItem = { code: string; value?: string; detail?: string }

/** A Mastercard parameter's Actual Indicator on the merchant, the value its column shows on a Mastercard queue. */
function mcMeasure(m: Merchant, code: ParamCode): string {
  switch (code) {
    case "P#C1":
      return mcBand(m.mcScore)
    case "P#C2":
      return formatSigned(m.scoreDelta, "")
    case "P#C5":
      return formatSigned(m.mcJump, "")
    case "P#C7":
      return formatSigned(m.mcNewHigh, "")
    case "P#C11":
      return formatSigned(m.volumePct, "%")
  }
}

const mcItem = (m: Merchant, code: ParamCode): ParamItem => ({
  code,
  value: mcMeasure(m, code),
  detail: m.paramActuals.find((p) => p.code === code)?.actual,
})

/** A VisionWeb parameter with the merchant's actual: its first figure inline, the whole actual in the tooltip. */
const vwItem = (mid: string, code: string): ParamItem => {
  const actual = vwActualFor(mid, code)
  return { code, value: actual?.split(" · ")[0], detail: actual }
}

/** A group's parameters with the merchant's values. */
const groupItems = (g: SourceGroup, m: Merchant): ParamItem[] =>
  g.source === "Mastercard" ? (groupParams(g) as ParamCode[]).map((c) => mcItem(m, c)) : groupParams(g).map((c) => vwItem(m.mid, c))

/** An MCC as Merchant Information reads it: the code, then its English description. */
const mccText = (m: Merchant) => `${m.mcc} ${m.mccDescription}`

/**
 * One row per merchant, carrying its latest alert and all its alerts, latest first, and the merchant's work as its page
 * shows it: Titan's when a Mastercard queue alerted on it, otherwise its latest VisionWeb alert's.
 */
function byMerchant(rows: Row[], merchantWork: (mid: string) => WorkState): Row[] {
  const groups = new Map<string, Row[]>()
  for (const r of rows) groups.set(r.merchant.mid, [...(groups.get(r.merchant.mid) ?? []), r])
  return [...groups.values()].map((g) => {
    const sorted = [...g].sort((x, y) => minutesOf(y.alert.time) - minutesOf(x.alert.time))
    const vwOnly = sorted.every((r) => r.alert.vwStatus)
    const work = vwOnly ? sorted[0] : merchantWork(sorted[0].merchant.mid)
    return { ...sorted[0], status: work.status, dispositions: work.dispositions, assignee: work.assignee, alerts: sorted.map((r) => r.alert) }
  })
    // The list's own order, which Default Order returns to: MC Score, highest first (owner, 2026-12-10). Sort's fields
    // still start ascending, as aperia-ds5 sets them.
    .sort((x, y) => y.merchant.mcScore - x.merchant.mcScore)
}

function sortValue(row: Row, id: ColumnId): string | number {
  const { merchant: m, alert: a } = row
  switch (id) {
    case "workStatus":
      return ["unworked", "wip", "worked"].indexOf(row.status)
    case "disposition":
      return row.dispositions?.join(", ") ?? ""
    case "assignee":
      return row.assignee ?? ""
    case "lockedBy":
      return lockHolder(row)
    case "mid":
      return m.mid
    case "merchantName":
      return m.name
    case "queueName":
      return (row.alerts ?? [a]).length
    case "mcc":
      return m.mcc
    case "iso":
      return m.iso
    case "subIso":
      return m.subIso
    case "agent":
      return m.agent
    case "violated":
      return violatedOf(row).join(",")
    case "vwAlerts":
      return vwOf(row).join(",")
    case "parameters":
      return allParams(row).length
    case "mcScore":
    case "mcBand":
      return m.mcScore
    case "scoreDelta":
      return m.scoreDelta
    case "newHigh":
      return m.mcNewHigh
    case "jump":
      return m.mcJump
    case "volScore":
      return m.volumePct
    case "netAmount":
      return m.netAmount
    case "history":
      return m.history90d
    case "alertRealert":
      return alertKind(a)
    case "alertTime":
      return a.time
    case "avgNetTicket":
      return m.avgNetTicket
    case "dbaName":
      return m.dba
    case "daysSinceBoarding":
      return m.daysSinceBoarding
    case "feedHealth":
      return m.feedHealth
    case "largestTxn":
      return m.largestTxn
    case "mcHighToday":
      return m.mcHighToday
    case "mcScore24hAvg":
      return m.mcScore24hAvg
    case "txnCount":
      return m.txnCount
    case "openCases":
      return row.openCases
    case "partialHistory":
      return partialHistory(m, a.queueId).length ? "Yes" : "No"
    case "reasonCode":
      // A–Z by pattern, as the cell reads.
      return MC_REASON_CODES[latestReasonCode(m)]?.pattern ?? ""
  }
}

/** The opening line of a popup a count opens: how many it lists. The row it opens from already names the merchant. */
function PopupTitle({ children }: { children: React.ReactNode }) {
  return (
    <PopoverHeader>
      <PopoverTitle>{children}</PopoverTitle>
    </PopoverHeader>
  )
}

/**
 * How many queues alerted on the merchant. Clicking the count (or tapping it) opens the list of those queues, each
 * name with its mark, opening the queue.
 */
/** The Queues and Parameters popups' layout: one section per system, under its mark and name, then its rows with a
 * line between each. */
function SourceSection({ source, children }: { source: QueueSource; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
        <SourceLogo source={source} />
        {source}
      </h3>
      <ul className="flex flex-col">{children}</ul>
    </section>
  )
}

/** A row in a popup's section, with a line above every row but the first. */
const sectionRow = (i: number, className?: string) => cn("py-2 text-sm", i > 0 && "border-t", className)

/** Both popups are one width, so they read as one kind of panel. */
const POPUP_WIDTH = "w-[400px]"

/**
 * A merchant's dispositions, read in a cell: always as their count, "1 Disposition" or "4 Dispositions", in the outline
 * button the Queues and Parameters counts use, opening the list, so every row of the column reads the same way. The
 * button names what it counts, which a bare number would not. An em dash when there are none.
 */
export function Dispositions({ list, label }: { list?: string[]; label: string }) {
  if (!list?.length) return <span className="text-muted-foreground">—</span>
  return (
    <Popover>
      <PopoverTrigger asChild>
        <CountButton count={list.length} one="Disposition" many="Dispositions" aria-label={`${countOf(list.length, "disposition", "dispositions")}, ${label}`} />
      </PopoverTrigger>
      <PopoverContent align="start" className={POPUP_WIDTH}>
        <PopupTitle>{countOf(list.length, "Disposition", "Dispositions")}</PopupTitle>
        <ul className="flex flex-col">
          {list.map((d, i) => (
            <li key={d} className={sectionRow(i)}>
              {d}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function QueueCount({ row }: { row: Row }) {
  const all = row.alerts ?? [row.alert]
  return (
    <Popover>
      <PopoverTrigger asChild>
        <CountButton count={all.length} one="Detection Queue" many="Detection Queues" aria-label={`${countOf(all.length, "detection queue", "detection queues")}, ${row.merchant.name}`} />
      </PopoverTrigger>
      <PopoverContent align="end" className={POPUP_WIDTH}>
        <PopupTitle>
          {all.length} {all.length === 1 ? "Detection Queue" : "Detection Queues"}
        </PopupTitle>
        {/* Only the queues, by system as the Parameters popup is: each one's name, opening the queue. The section carries
            the system's mark, so the rows do not repeat it. */}
        <div className="flex flex-col gap-3">
          {bySource(row).map((g) => (
            <SourceSection key={g.source} source={g.source}>
              {g.alerts.map((a, i) => (
                <li key={a.id} className={sectionRow(i)}>
                  <RecordLink asChild>
                    <Link href={reportHref(a.queueId)}>{getQueue(a.queueId)?.name}</Link>
                  </RecordLink>
                </li>
              ))}
            </SourceSection>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * How many parameters alerted on the merchant, a count per system beside its mark. Clicking it opens the list:
 * each parameter by system, with its name and the merchant's value on it.
 */
function ParamCount({ row }: { row: Row }) {
  const groups = bySource(row)
  const total = groups.reduce((n, g) => n + groupParams(g).length, 0)
  return (
    <Popover>
      <PopoverTrigger asChild>
        {/* One outline button with a part per system, divided like a button group, so the whole count is one target. */}
        <Button variant="outline" size="sm" aria-label={`${total} ${total === 1 ? "parameter" : "parameters"}, ${row.merchant.name}`}>
          {/* Mark, count, divider, mark, count: one row with the same gap between every part, the count in body text. */}
          <span className="inline-flex items-center gap-2 text-sm tabular-nums">
            {groups.map((g, i) => (
              <React.Fragment key={g.source}>
                {i > 0 && <span aria-hidden className="bg-border h-4 w-px" />}
                {/* The Mastercard mark keeps its own size: a button sizes any other svg to 16px square. */}
                {g.source === "Mastercard" ? <McLogo className="size-auto h-[13px]" /> : <VwLogo />}
                <span>{groupParams(g).length}</span>
              </React.Fragment>
            ))}
          </span>
        </Button>
      </PopoverTrigger>
      <ParameterList sections={groups.map((g) => ({ source: g.source, items: groupItems(g, row.merchant) }))} />
    </Popover>
  )
}

/**
 * The standard way into a merchant's parameters, where a row has no single queue's alert to open DQ Details on: a count,
 * "3 Parameters", that opens the list of them. (A row on one queue's alert opens DQ Details instead: DqDetailsLink.)
 */
function ParameterCount({ merchant, source, items }: { merchant: Merchant; source: QueueSource; items: ParamItem[] }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <CountButton
          count={items.length}
          one="Parameter"
          many="Parameters"
          aria-label={`${items.map((p) => p.code).join(", ")}, ${source} parameters for ${merchant.name}`}
        />
      </PopoverTrigger>
      <ParameterList sections={[{ source, items }]} />
    </Popover>
  )
}

/**
 * A merchant's alerted parameters, by system: each one's code and name with its definition on the help mark, and the
 * merchant's value on it. Every parameters popup is this list, as DQ Details is for one queue's alert.
 */
function ParameterList({ sections }: { sections: { source: QueueSource; items: ParamItem[] }[] }) {
  const total = sections.reduce((n, s) => n + s.items.length, 0)
  const contentRef = React.useRef<HTMLDivElement>(null)
  return (
    // Opening focuses the popup itself, not its first control: that is a help mark, whose tooltip would open on its own
    // and cover the title (as DQ Details focuses Close). The first Tab then reaches the first help mark.
    <PopoverContent
      ref={contentRef}
      tabIndex={-1}
      align="start"
      className={cn(POPUP_WIDTH, "outline-none")}
      onOpenAutoFocus={(e) => {
        e.preventDefault()
        contentRef.current?.focus()
      }}
    >
      <PopupTitle>{countOf(total, "Parameter", "Parameters")}</PopupTitle>
      <div className="flex flex-col gap-3">
        {sections.map((s) => (
          <SourceSection key={s.source} source={s.source}>
            {s.items.map((p, i) => (
              <li key={p.code} className={sectionRow(i, "flex items-baseline justify-between gap-4")}>
                {/* The code and name; the definition is on the help mark. */}
                <ParameterCode code={p.code} />
                <span className="shrink-0 tabular-nums">{p.detail ?? p.value}</span>
              </li>
            ))}
          </SourceSection>
        ))}
      </div>
    </PopoverContent>
  )
}

/**
 * Partial History in a queue: No, or Yes with a help mark whose tooltip gives each short period's days covered, as DQ
 * Details words them ("P#C2 Baseline Period: 28 of 30 days covered").
 */
function PartialHistory({ merchant, queueId }: { merchant: Merchant; queueId: string }) {
  const short = partialHistory(merchant, queueId)
  if (!short.length) return "No"
  return (
    <span className="inline-flex items-center gap-1.5">
      Yes
      <HelpMark label={`Partial History, ${merchant.name}`} title="Days Covered">
        <ul>
          {short.map((p) => (
            <li key={p.code}>
              {parameterLabel(p.code)}, {p.setting}: {p.covered} of {p.days} days covered
            </li>
          ))}
        </ul>
      </HelpMark>
    </span>
  )
}

/**
 * A Mastercard parameter's value with what it rests on: a help mark beside it lists the figures, as Partial History's
 * does, on the value's right (owner, 2026-12-11). A merchant with no prior day has nothing to compare: an em dash, and
 * no mark.
 */
function WithBreakdown({ title, merchant, lines, children }: { title: string; merchant: Merchant; lines: Breakdown[] | null; children: React.ReactNode }) {
  if (!lines) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      {children}
      <HelpMark label={`${title}, ${merchant.name}`} title={title}>
        <ul>
          {lines.map((l) => (
            <li key={l.label}>
              {l.label}: {l.value}
            </li>
          ))}
        </ul>
      </HelpMark>
    </span>
  )
}

function Cell({ row, col }: { row: Row; col: ColumnDef }) {
  const reportDay = useReportDay()
  const { merchant: m, alert: a } = row
  // A merchant opens under the page it is listed on: under the queue on a queue's page, so the sidebar stays on Queues.
  const queueId = queueOfPath(usePathname())
  switch (col.id) {
    case "workStatus":
      // The status only: a merchant is worked on its own page (a VisionWeb queue's alert, in VisionWeb). WIP is held by
      // its assignee, in either system: someone else's shows a lock on the badge.
      return <WorkStatusBadge work={{ status: row.status, assignee: row.assignee }} />
    case "disposition":
      return <Dispositions list={row.dispositions} label={m.name} />
    case "assignee":
      return <PersonName name={row.assignee} />
    case "lockedBy":
      return <PersonName name={lockHolder(row) || undefined} />
    case "mid":
      return <span className="tabular-nums">{m.mid}</span>
    case "merchantName":
      return (
        <RecordLink asChild className="max-w-60" title={m.name}>
          <Link href={merchantHref(m.mid, queueId)}>{m.name}</Link>
        </RecordLink>
      )
    case "queueName":
      return <QueueCount row={row} />
    case "parameters":
      return <ParamCount row={row} />
    case "mcc":
      return mccText(m)
    case "violated":
      // A merchant in several queues: its parameters merged, and DQ Details per queue in the Queue column's "+N".
      if (row.alerts && row.alerts.length > 1)
        return <ParameterCount merchant={m} source="Mastercard" items={(violatedOf(row) as ParamCode[]).map((c) => mcItem(m, c))} />
      // The queue's parameters open its DQ Details.
      return <DqDetailsLink mid={m.mid} merchantName={m.name} queueId={a.queueId} codes={a.violated} />
    case "vwAlerts": {
      // VisionWeb's own alerts on the merchant, beside Titan's MC Parameters: each P-code names its parameter on hover.
      const vw = vwOf(row)
      if (!vw.length) return <span className="text-muted-foreground">—</span>
      // On a VisionWeb queue, its parameters open its DQ Details, read only.
      if (a.vwViolated) return <DqDetailsLink mid={m.mid} merchantName={m.name} queueId={a.queueId} codes={a.vwViolated} />
      return <ParameterCount merchant={m} source="VisionWeb" items={vw.map((c) => vwItem(m.mid, c))} />
    }
    case "mcScore":
      // The Mastercard mark says whose score it is.
      return (
        <span className="inline-flex items-center gap-1.5">
          <McLogo />
          <span className="tabular-nums">{m.mcScore}</span>
        </span>
      )
    case "mcBand":
      return <McBandBadge score={m.mcScore} />
    case "reasonCode": {
      return <ReasonPattern code={latestReasonCode(m)} />
    }
    case "partialHistory":
      return <PartialHistory merchant={m} queueId={a.queueId} />
    case "scoreDelta":
      return (
        <WithBreakdown title={col.header ?? col.label} merchant={m} lines={m.daysSinceBoarding ? scoreDeltaBreakdown(m, a.queueId) : null}>
          <Signed value={m.scoreDelta} />
        </WithBreakdown>
      )
    case "newHigh":
      return (
        <WithBreakdown title={col.header ?? col.label} merchant={m} lines={m.daysSinceBoarding ? newHighBreakdown(m, a.queueId) : null}>
          <Signed value={m.mcNewHigh} />
        </WithBreakdown>
      )
    case "jump":
      return (
        <WithBreakdown title={col.header ?? col.label} merchant={m} lines={jumpBreakdown(m)}>
          <Signed value={m.mcJump} />
        </WithBreakdown>
      )
    case "volScore":
      return (
        <WithBreakdown title={col.header ?? col.label} merchant={m} lines={m.daysSinceBoarding ? netAmountDeltaBreakdown(m, a.queueId) : null}>
          <Signed value={m.volumePct} suffix="%" />
        </WithBreakdown>
      )
    case "netAmount":
      return <Amount value={m.netAmount} />
    case "history":
      return <span className="tabular-nums">{m.history90d}</span>
    case "alertRealert":
      // On Alerted Merchants, the merchant's kind across its queues: Re-Alert only when every alert re-alerted. Each
      // queue's own kind is in the Queues popup.
      if (row.alerts) return (row.alerts ?? []).every((x) => alertKind(x) === "Re-Alert") ? "Re-Alert" : "Alert"
      return alertKind(a)
    case "alertTime":
      // The latest alert (a merchant row's alert is its latest); each queue's time is in the Queues popup.
      return `${reportDay} ${a.time}`
    case "avgNetTicket":
      return <Amount value={m.avgNetTicket} />
    case "dbaName":
      return m.dba
    case "iso":
      return m.iso
    case "subIso":
      return m.subIso
    case "agent":
      return m.agent
    case "daysSinceBoarding":
      return m.daysSinceBoarding.toLocaleString()
    case "feedHealth":
      return m.feedHealth
    case "largestTxn":
      return <Amount value={m.largestTxn} />
    case "mcHighToday":
      return m.mcHighToday
    case "mcScore24hAvg":
      return m.mcScore24hAvg
    case "txnCount":
      return m.txnCount
    case "openCases":
      // A plain number, 0 included: no open case is a fact, not a missing value.
      return <span className="tabular-nums">{row.openCases}</span>
  }
}

const BANDS: McBand[] = ["Critical", "High", "Medium", "Low", "Very Low"]

const NUMERIC: ColumnId[] = [
  "mcScore", "scoreDelta", "newHigh", "jump", "volScore", "netAmount", "history", "avgNetTicket",
  "daysSinceBoarding", "largestTxn", "mcHighToday", "mcScore24hAvg", "txnCount", "openCases",
]
const MONEY: ColumnId[] = ["netAmount", "avgNetTicket", "largestTxn"]

const choices = (values: readonly string[]) => values.map((v) => ({ value: v, text: v }))

/** The Mastercard-parameter columns: MC Parameters and each parameter's Actual Indicator. */
const MC_PARAMETER_COLUMNS: ColumnId[] = ["violated", "mcBand", "scoreDelta", "newHigh", "jump", "volScore", "partialHistory"]

/**
 * The columns a queue's grid leaves out, as a queue alerts on one system's parameters only: a Mastercard queue shows no
 * VW Parameters, and a VisionWeb queue no Mastercard parameters or their Actual Indicators.
 */
/** Whether Titan works the row's merchant: it has a Mastercard alert. One only VisionWeb alerted on is worked there. */
const worksInTitan = (row: Row) => (row.alerts ?? [row.alert]).some((a) => isWorkable(getQueue(a.queueId)))

const notInQueue = (workable: boolean): ColumnId[] => (workable ? ["vwAlerts"] : [...MC_PARAMETER_COLUMNS, "lockedBy"])

/**
 * The columns the grid holds in this scope. Every one a filter reaches is a column users can show (owner, 2026-12-10):
 * a grid never filters on a value it hides.
 */
const gridColumns = (scope: ViewScope, workable: boolean) => {
  const out = scope === "queue" ? notInQueue(workable) : []
  return columnsForScope(scope).filter((c) => !out.includes(c.id))
}

/** One filter field per column the grid holds (shown or hidden in the current view). */
function filterFields(scope: ViewScope, workable: boolean, people: string[], holders: string[]): FilterField<Row>[] {
  return gridColumns(scope, workable).map((c): FilterField<Row> => {
    const label = c.label
    switch (c.id) {
      case "workStatus":
        return { id: c.id, label, type: "enum", options: choices(["Unworked", "WIP", "Worked"]), read: (r) => STATUS_LABEL[r.status] }
      case "disposition":
        return { id: c.id, label, type: "enum", options: choices(DISPOSITIONS), read: (r) => r.dispositions ?? [] }
      case "assignee":
        // Picked from a list, as the people who work merchants are a known few.
        return { id: c.id, label, type: "enum", options: choices(people), read: (r) => r.assignee ?? "" }
      case "lockedBy":
        // Everyone who holds a merchant, A–Z: pick yourself for your own work.
        return { id: c.id, label, type: "enum", options: choices(holders), read: lockHolder }
      case "partialHistory":
        return { id: c.id, label, type: "enum", options: choices(["Yes", "No"]), read: (r) => sortValue(r, c.id) as string }
      case "mcc":
        // Typed text, matching the code or its description.
        return { id: c.id, label, type: "text", read: (r) => mccText(r.merchant) }
      case "iso":
      case "subIso":
      case "agent": {
        // Picked from a list: a client's hierarchy is a known set. Under Hierarchy, first in the Column list (owner,
        // 2026-12-21; the Column list's groups and search are Titan's patch of aperia-ds5, patches/).
        const level = c.id
        return { id: level, label, group: "Hierarchy", type: "enum", options: choices(hierarchyValues(level)), read: (r) => r.merchant[level] }
      }
      case "reasonCode":
        // Picked by pattern, as the sheet asks: one choice covers the pattern's code in every merchant group.
        return { id: c.id, label, type: "enum", options: choices([...FRAUD_PATTERNS, ...GENUINE_PATTERNS]), read: (r) => MC_REASON_CODES[latestReasonCode(r.merchant)]?.pattern ?? "" }
      case "mcBand":
        return { id: c.id, label, type: "enum", options: choices(BANDS), read: (r) => mcBand(r.merchant.mcScore) }
      case "queueName":
        // Typed text: new detection queues keep arriving, so the filter is not a fixed list.
        return { id: c.id, label, type: "text", read: (r) => (r.alerts ?? [r.alert]).map((a) => getQueue(a.queueId)?.name ?? "").join(" · ") }
      case "violated":
        return { id: c.id, label, type: "enum", options: paramChoices(PARAM_ORDER), read: (r) => violatedOf(r) }
      case "alertRealert":
        return { id: c.id, label, type: "enum", options: choices(["Alert", "Re-Alert"]), read: (r) => (r.alerts ? bySource(r).map(groupKind) : alertKind(r.alert)) }
      case "parameters":
        return { id: c.id, label, type: "enum", options: [...paramChoices(PARAM_ORDER), ...vwChoices()], read: allParams }
      case "vwAlerts":
        return { id: c.id, label, type: "enum", options: vwChoices(), read: (r) => vwOf(r) }
      default:
        if (MONEY.includes(c.id)) return { id: c.id, label, type: "money", read: (r) => Number(sortValue(r, c.id)) }
        if (NUMERIC.includes(c.id)) return { id: c.id, label, type: "number", read: (r) => Number(sortValue(r, c.id)) }
        return { id: c.id, label, type: "text", read: (r) => String(sortValue(r, c.id)) }
    }
  })
}

/** Every ISO, Sub-ISO or Agent the merchants have, A–Z. */
const hierarchyValues = (level: "iso" | "subIso" | "agent") => [...new Set(MERCHANTS.map((m) => m[level]))].sort()

/** Who holds the row's merchant in WIP, in Titan; blank for any other row. */
const lockHolder = (r: Row) => (r.status === "wip" && worksInTitan(r) ? (r.assignee ?? "") : "")

/** Parameter options for a filter, each as "code · name", as the parameter shows everywhere. */
const paramChoices = (codes: readonly string[]) => codes.map((v) => ({ value: v, text: parameterLabel(v) }))
const vwChoices = () => paramChoices(Object.keys(VW_PARAMETERS))

const compare = (x: string | number, y: string | number) =>
  typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en", { numeric: true })

/**
 * A Titan column as a DataTable column. Its value is what its filter reads (aperia-ds5 filters a column by its value,
 * not by the field's `read`), so a status filters by "Unworked" and Parameters by each code; it sorts by Titan's own
 * order (`sortValue`), and its cell renders as Titan draws it.
 */
function tableColumn(col: ColumnDef, field: FilterField<Row>): TableColumn<DataTableFeatures, Row> {
  return {
    id: col.id,
    accessorFn: (row) => field.read?.(row) as never,
    sortFn: (a, b) => compare(sortValue(a.original, col.id), sortValue(b.original, col.id)),
    header: col.header ?? col.label,
    // Each column keeps the width Titan set for it, so values have room to breathe.
    meta: { align: col.align === "right" ? "right" : undefined, cellClassName: col.minWidth },
    cell: ({ row }) => <Cell row={row.original} col={col} />,
  }
}

/** The columns that stay put at the left, by place: Work Status (1st) and Merchant Name (3rd), the locked columns that
 *  say whose row it is (owner, 2026-12-18). MID, between them, shows at rest and slides under Merchant Name. */
const FROZEN_AT = [1, 3]
/** The room the rest of the grid keeps beside them; narrower, nothing freezes, so a phone still scrolls the grid. */
const FROZEN_ROOM = 320

/**
 * Work Status and Merchant Name, frozen at the left while the rest scroll under them, so each row keeps its merchant
 * and its work status in view (the doc's change requests; owner, 2026-12-18). aperia-ds5 pins only at the right end, so
 * Titan freezes them, as it freezes the headings: by place, headings and cells alike, from the grid's wrapper. Each
 * takes its row's fill, as aperia-ds5's pinned column does, and Merchant Name a divider on its right while columns
 * scroll under it.
 */
const FROZEN = [
  "[&[data-freeze]_tr>:is(:nth-child(1),:nth-child(3))]:sticky [&[data-freeze]_tr>:is(:nth-child(1),:nth-child(3))]:z-1 [&[data-freeze]_tr>:is(:nth-child(1),:nth-child(3))]:bg-card",
  "[&[data-freeze]_tr>:nth-child(1)]:left-0 [&[data-freeze]_tr>:nth-child(3)]:left-(--frozen-left)",
  "[@media(hover:hover)]:[&[data-freeze]_tbody_tr:hover>:is(:nth-child(1),:nth-child(3))]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]",
  "[&[data-freeze]_tbody_tr:has([aria-expanded=true])>:is(:nth-child(1),:nth-child(3))]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]",
  "[&[data-scrolled-left]_tr>:nth-child(3)]:after:absolute [&[data-scrolled-left]_tr>:nth-child(3)]:after:inset-y-0 [&[data-scrolled-left]_tr>:nth-child(3)]:after:right-0 [&[data-scrolled-left]_tr>:nth-child(3)]:after:w-px [&[data-scrolled-left]_tr>:nth-child(3)]:after:bg-border",
].join(" ")

/**
 * Measures the frozen columns, sets where Merchant Name sticks (--frozen-left), and freezes them only while the grid
 * has room beside them (data-freeze); marks when columns scroll under them (data-scrolled-left), for their divider.
 */
function useFrozenColumns(on: boolean, deps: unknown[]) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const root = ref.current
    const box = root?.querySelector<HTMLElement>("[data-slot=table-container]")
    if (!on || !root || !box) return
    const measure = () => {
      const row = [...(root.querySelector("thead tr")?.children ?? [])] as HTMLElement[]
      const heads = FROZEN_AT.map((n) => row[n - 1]).filter(Boolean)
      const widths = heads.map((h) => h.offsetWidth)
      // Merchant Name sticks right after Work Status.
      root.style.setProperty("--frozen-left", `${widths[0] ?? 0}px`)
      const total = widths.reduce((a, b) => a + b, 0)
      root.toggleAttribute("data-freeze", heads.length === FROZEN_AT.length && box.clientWidth >= total + FROZEN_ROOM)
      root.toggleAttribute("data-scrolled-left", root.hasAttribute("data-freeze") && box.scrollLeft > 0)
    }
    measure()
    const resized = new ResizeObserver(measure)
    resized.observe(box)
    box.addEventListener("scroll", measure, { passive: true })
    return () => {
      resized.disconnect()
      box.removeEventListener("scroll", measure)
      root.removeAttribute("data-freeze")
      root.removeAttribute("data-scrolled-left")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ...deps])
  return ref
}

const TABS: [StatusTab, string][] = [
  ["all", "All"],
  ["unworked", "Unworked"],
  ["wip", "WIP"],
  ["worked", "Worked"],
]

export function AlertGrid({
  rows,
  scope,
  initialTab = "all",
  workable = true,
}: {
  rows: Row[]
  scope: ViewScope
  /** The status tab the grid opens on, such as the one a Queues count links to. */
  initialTab?: StatusTab
  /** False for a VisionWeb queue, worked in VisionWeb: its statuses show but do not change, and it shows VisionWeb's
   * parameters only. */
  workable?: boolean
}) {
  const { viewState, merchantWork } = useTitan()
  const state = viewState[scope]
  const view = state.views.find((v) => v.id === state.activeId) ?? state.views[0]

  // The status tabs: the merchants to work through, by status, on a queue's grid and Alerted Merchants alike.
  const queueLevel = scope === "queue"
  const [tab, setTab] = React.useState<StatusTab>(initialTab)
  // Last Updated by's choices: everyone who holds or worked a merchant in the grid, A–Z.
  const people = React.useMemo(() => [...new Set(rows.map((r) => r.assignee).filter((n): n is string => !!n))].sort(), [rows])
  // Locked by's choices: everyone who holds a merchant in WIP in Titan, A–Z.
  const holders = React.useMemo(() => [...new Set(rows.map(lockHolder).filter(Boolean))].sort(), [rows])
  const fields = React.useMemo(() => filterFields(scope, workable, people, holders), [scope, workable, people, holders])

  // Every column the grid holds, in Edit View's order: the locked columns, the view's columns (shown or not), then the
  // filter-only ones. Only the locked and the view's shown columns show.
  const viewColumns = view?.columns
  const { columns, visibility } = React.useMemo(() => {
    const held = gridColumns(scope, workable)
    const ids = new Set(held.map((c) => c.id))
    const ordered = [
      ...lockedColumns(scope).map((c) => c.id),
      ...(viewColumns ?? []).map((c) => c.id),
      ...held.map((c) => c.id),
    ].filter((id, i, all) => ids.has(id) && all.indexOf(id) === i)
    const shown = new Set([...lockedColumns(scope).map((c) => c.id), ...(viewColumns ?? []).filter((c) => c.visible).map((c) => c.id)])
    const titan = ordered.map((id) => tableColumn(columnById(id), fields.find((f) => f.id === id)!))
    return {
      // Both grids are worked from their list: a row's actions are Merchant Details' own, for the merchant as a whole, in
      // its More actions menu (owner, 2026-12-18). Working a merchant from one detection queue's list changes it in every
      // detection queue, for the alerts so far, as VisionWeb's Barometer Report does (the doc's writer, 2026-12-21). A
      // merchant only VisionWeb alerted on is worked there, so it has none, and a VisionWeb queue's grid no column.
      columns: workable
        ? [...titan, actionsColumn<Row>((row) => (worksInTitan(row) ? <RowWorkMenu mid={row.merchant.mid} name={row.merchant.name} /> : null))]
        : titan,
      visibility: Object.fromEntries(ordered.map((id) => [id, shown.has(id)])),
    }
  }, [scope, workable, viewColumns, fields])

  // The unified grid (every queue) has one row per merchant; a queue's grid has one row per merchant in that queue.
  const base = React.useMemo(() => (queueLevel ? rows : byMerchant(rows, merchantWork)), [queueLevel, rows, merchantWork])
  const data = tab === "all" ? base : base.filter((r) => r.status === tab)

  // Built from DataTable's parts, laid out as DataTable lays them out, so the grid can hold columns it does not show.
  const table = useDataTable({ columns, data })

  // The tabs count what the search and filters leave, every status alike, so each tab's number is the rows it would show.
  // A second table holds every status and takes the grid's search and filters as they change.
  const counter = useDataTable({ columns, data: base })
  const { globalFilter, columnFilters } = table.store.state
  const filterKey = JSON.stringify([globalFilter, columnFilters])
  React.useEffect(() => {
    counter.setGlobalFilter(globalFilter)
    counter.setColumnFilters(columnFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])
  const left = counter.getFilteredRowModel().rows.map((r) => r.original)
  // Counted by row: by merchant on Alerted Merchants.
  const counts = {
    all: left.length,
    unworked: left.filter((r) => r.status === "unworked").length,
    wip: left.filter((r) => r.status === "wip").length,
    worked: left.filter((r) => r.status === "worked").length,
  }
  // Applied while rendering, before anything paints, so a hidden column never shows for a moment.
  const visibilityKey = JSON.stringify(visibility)
  const [appliedKey, setAppliedKey] = React.useState<string | null>(null)
  if (appliedKey !== visibilityKey) {
    setAppliedKey(visibilityKey)
    table.setColumnVisibility(visibility)
    counter.setColumnVisibility(visibility)
  }
  const sortFields = dataTableSortFields(table)

  // Both grids (owner, 2026-12-18): Alerted Merchants is worked from its ⋯ at the far right too.
  const frozen = useFrozenColumns(true, [columns, visibilityKey, data])

  return (
    <div ref={frozen} data-slot="data-table" className={cn("w-full", FROZEN)}>
      {/* Always shown, unlike DataTable's: a status tab with no rows keeps its tabs, search and filters. */}
      <DataTableToolbar
        table={table}
        search={{ placeholder: "Search MID or merchant name" }}
        filters={{ fields: aToZ(fields) }}
        // The standard Sort button, beside headings that sort the same one sort.
        sort={sortFields}
      >
        <Tabs value={tab} onValueChange={(v) => setTab(v as StatusTab)}>
          <TabsList>
            {TABS.map(([value, label]) => (
              <TabsTrigger key={value} value={value} className="gap-1.5">
                {label}
                <CountBadge count={counts[value]} active={tab === value} />
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </DataTableToolbar>
      <DataTableContent table={table} sort={sortFields} footer={<DataTablePagination table={table} />} />
    </div>
  )
}

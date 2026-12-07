"use client"

import * as React from "react"
import { CircleHelp, ExternalLink } from "lucide-react"

import { Avatar, AvatarFallback, Button, PageHeader } from "aperia-ds5"
import { Card, CardContent, CardHeader, CardTitle } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import type { FilterField } from "aperia-ds5/list"
import {
  DataTableContent,
  DataTablePagination,
  DataTableToolbar,
  dataTableSortFields,
  isDataTableEmpty,
  useDataTable,
  type ColumnDef,
  type DataTableFeatures,
} from "aperia-ds5/data-table"
import { WorkActions, WorkLockBanner, WorkStatusBadge } from "@/components/titan/work-actions"
import { McScoreCard } from "@/components/titan/mc-score-card"
import { MerchantInfoCard } from "@/components/titan/merchant-info-card"
import { MerchantNotes } from "@/components/titan/merchant-notes"
import { MerchantCases } from "@/components/titan/merchant-cases"
import { AlertHistory, RangeSelect, ViolatedParameters, type Range } from "@/components/titan/alert-activity"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { useTitan } from "@/lib/store"
import { usePathname, useRouter } from "next/navigation"
import { CasePaneFromAddress } from "@/components/titan/case-pane-address"
import { PaneClose } from "@/components/titan/case-pane"
import { caseHref, queueOfPath } from "@/lib/routes"
import { alertsForMerchant, allAlertsForMerchant, MC_REASON_CODES, getMerchant, transactionsFor, type Merchant } from "@/lib/data"
import { Amount } from "@/components/titan/numbers"


/** "06:12 PM" as minutes after midnight, so times sort in the order of the day. */
function minutesOf(time: string) {
  const [, h, m, ap] = time.match(/(\d+):(\d+)(?::\d+)?\s*(AM|PM)/i) ?? []
  if (!h) return 0
  return ((Number(h) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m)
}


type AlertTab = "parameters" | "history"

/**
 * Violated Parameters and Parameter Violation History in one card titled Alerts: the tabs sit under the title (Card: tabs
 * go inside the card), and the chosen tab's table runs straight in the card to its edges. Alert Status and Today's Cycles
 * are left out until they are confirmed for MVP.
 *
 * History's range scopes that one view, so it sits at the end of the tabs row while History is open, not in the list's
 * toolbar, where it read as a filter. Below md, where the tabs fill the row, it takes a full-width row of its own under
 * them (owner, 2026-12-07, with aperia-ds5; scripts/range-placement.test.mjs).
 */
function AlertStatusCard({ merchant }: { merchant: Merchant }) {
  const [tab, setTab] = React.useState<AlertTab>("parameters")
  const [range, setRange] = React.useState<Range>("90")
  return (
    // No gap of the card's own between its parts: each grid's toolbar holds its own space.
    <Card className="gap-0">
      <CardHeader>
        <CardTitle>Alerts</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pt-4 md:flex-row md:items-center md:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as AlertTab)}>
          <TabsList>
            <TabsTrigger value="parameters">Violated Parameters</TabsTrigger>
            <TabsTrigger value="history">Parameter Violation History</TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "history" && <RangeSelect value={range} onChange={setRange} className="max-md:w-full" />}
      </CardContent>
      {tab === "parameters" ? <ViolatedParameters merchant={merchant} /> : <AlertHistory merchant={merchant} range={range} />}
    </Card>
  )
}

/** Descriptions come from source data; always show them with a capital first letter. */
const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** An MC reason code, with a help icon that shows the code's description on hover or focus. */
function ReasonCode({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {code}
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" className="cursor-pointer rounded-sm" aria-label={`Description of ${code}`}>
            <CircleHelp className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-96">
          {sentenceCase(MC_REASON_CODES[code] ?? "")}
        </TooltipContent>
      </Tooltip>
    </span>
  )
}

type Txn = ReturnType<typeof transactionsFor>[number]

const values = <T,>(rows: T[], read: (r: T) => string) =>
  [...new Set(rows.map(read))].sort().map((v) => ({ value: v, text: v }))

/** "10/28/2026" or "10/28/2026 05:48 PM" as a Date: the value a date filter and a date sort compare. */
const toDate = (text: string) => {
  const [date, hm = "12:00", ap = "AM"] = text.split(" ")
  const [mo, d, y] = date.split("/").map(Number)
  const [h, m] = hm.split(":").map(Number)
  return new Date(y, mo - 1, d, (h % 12) + (ap === "PM" ? 12 : 0), m)
}

const TXN_COLUMNS: ColumnDef<DataTableFeatures, Txn>[] = [
  // The dates are Dates, so Filter's day picker and the sort compare days and times, not text; the cell shows the text.
  { id: "report", accessorFn: (t) => toDate(t.reportDate), header: "Report Date", cell: ({ row }) => row.original.reportDate },
  // When the transaction happened, to the minute: the time matters, such as a 3 a.m. sale at a daytime merchant.
  {
    id: "date",
    accessorFn: (t) => toDate(t.dateTime),
    // By the moment, not the text: "04:15 PM" comes after "11:00 AM".
    sortFn: (x, y) => toDate(x.original.dateTime).getTime() - toDate(y.original.dateTime).getTime(),
    header: "Transaction Date and Time",
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{row.original.dateTime}</span>,
  },
  { id: "card", accessorFn: (t) => t.card, header: "Card Type" },
  { id: "country", accessorFn: (t) => t.country, header: "Country" },
  { id: "account", accessorFn: (t) => t.account, header: "Account Number", cell: ({ row }) => <span className="tabular-nums">{row.original.account}</span> },
  { id: "bin", accessorFn: (t) => t.bin, header: "BIN", cell: ({ row }) => <span className="tabular-nums">{row.original.bin}</span> },
  { id: "type", accessorFn: (t) => t.type, header: "Transaction Type" },
  { id: "amount", accessorFn: (t) => t.amount, header: "Transaction Amount", meta: { align: "right" }, cell: ({ row }) => <Amount value={row.original.amount} /> },
  { id: "rc", accessorFn: (t) => t.responseCode, header: "Response Code", meta: { align: "right" }, cell: ({ row }) => <span className="tabular-nums">{row.original.responseCode}</span> },
  { id: "file", accessorFn: (t) => t.fileSource, header: "File Source" },
  { id: "score", accessorFn: (t) => t.score, header: "Post-Txn Score", meta: { align: "right" }, cell: ({ row }) => <span className="tabular-nums">{row.original.score}</span> },
  { id: "reason", accessorFn: (t) => t.reasonCode, header: "MC Reason Code", meta: { align: "right" }, cell: ({ row }) => <ReasonCode code={row.original.reasonCode} /> },
]

/**
 * The merchant's transactions, a long list analysts search and narrow: the list toolbar (search, Filter and Sort), the
 * table with sorting headings, and its pager (Data Table: DataTableToolbar, then DataTableContent with card={false} and
 * DataTablePagination as its footer). A tab's body in Transactions and Cases: no card of its own.
 */
function TransactionHistory({ merchant }: { merchant: Merchant }) {
  const all = React.useMemo(() => transactionsFor(merchant), [merchant])
  const table = useDataTable({ columns: TXN_COLUMNS, data: all })
  // Each filter compares its column's value: list choices from the merchant's own transactions, numbers as numbers.
  const fields = React.useMemo<FilterField<Txn>[]>(
    () => [
      { id: "report", label: "Report Date", type: "day", read: (t) => toDate(t.reportDate) },
      { id: "date", label: "Transaction Date and Time", type: "day", read: (t) => toDate(t.dateTime) },
      { id: "card", label: "Card Type", type: "enum", options: values(all, (t) => t.card), read: (t) => t.card },
      { id: "country", label: "Country", type: "enum", options: values(all, (t) => t.country), read: (t) => t.country },
      { id: "type", label: "Transaction Type", type: "enum", options: values(all, (t) => t.type), read: (t) => t.type },
      { id: "amount", label: "Transaction Amount", type: "money", read: (t) => t.amount },
      { id: "score", label: "Post-Txn Score", type: "number", read: (t) => t.score },
      { id: "rc", label: "Response Code", type: "text", read: (t) => t.responseCode },
      { id: "file", label: "File Source", type: "enum", options: values(all, (t) => t.fileSource), read: (t) => t.fileSource },
      { id: "reason", label: "MC Reason Code", type: "text", read: (t) => t.reasonCode },
    ],
    [all]
  )
  const sortFields = dataTableSortFields(table)
  return (
    <div className="flex flex-col">
      {!isDataTableEmpty(table) && (
        <DataTableToolbar
          table={table}
          search={{ placeholder: "Search account number or BIN" }}
          filters={{ fields }}
          sort={sortFields}
          className="px-4 pt-4 pb-4"
        />
      )}
      <DataTableContent
        table={table}
        sort={sortFields}
        card={false}
        empty={{ title: "No Transactions" }}
        footer={<DataTablePagination table={table} />}
      />
    </div>
  )
}

type RecordTab = "cases" | "transactions"

/**
 * The merchant's cases and its transactions in one card, as Alerts holds its three lists: the tabs under the title
 * (Card: tabs go inside the card), the chosen tab's list straight in the card to its edges. Transaction History opens first.
 */
function TransactionsAndCasesCard({ merchant }: { merchant: Merchant }) {
  const [tab, setTab] = React.useState<RecordTab>("transactions")
  return (
    // No gap of the card's own between its parts, as Alerts: each list's toolbar holds its own space.
    <Card className="gap-0">
      <CardHeader>
        <CardTitle>Transactions and Cases</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <Tabs value={tab} onValueChange={(v) => setTab(v as RecordTab)}>
          <TabsList>
            <TabsTrigger value="transactions">Transaction History</TabsTrigger>
            <TabsTrigger value="cases">Cases</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardContent>
      {tab === "transactions" ? <TransactionHistory merchant={merchant} /> : <MerchantCases mid={merchant.mid} />}
    </Card>
  )
}

export function MerchantDetail({ mid }: { mid: string }) {
  const merchant = getMerchant(mid)!
  const { merchantWork, casePane } = useTitan()
  const router = useRouter()
  // The queue the page sits under, when opened from one: the case's own page stays under it too.
  const queueId = queueOfPath(usePathname())
  // With a case open beside it, the page is one of two panes and has its own Close, in its PageHeader's menu slot: it leaves the
  // case on its own page.
  const paneOpen = casePane?.mid === mid ? casePane : null
  // The merchant is worked here when a Mastercard queue alerted on it; a merchant only VisionWeb alerted on is worked
  // in VisionWeb.
  // The merchant's latest alert from each system: its state is where the merchant's work stands now. An alert that came
  // in after the merchant was worked is Unworked, so the merchant reads Unworked until it is worked again.
  const latest = <T extends { time: string }>(alerts: T[]) => [...alerts].sort((x, y) => minutesOf(y.time) - minutesOf(x.time))[0]
  const mcAlert = latest(alertsForMerchant(mid))
  // The merchant's work, the same on every merchant page: Titan's when a Mastercard queue alerted on it (worked here),
  // otherwise VisionWeb's (worked there, shown read only).
  const vwAlert = latest(allAlertsForMerchant(mid).filter((a) => a.vwStatus))
  const work = mcAlert ? merchantWork(mid) : vwAlert?.vwStatus

  return (
    <>
      <CasePaneFromAddress mid={mid} />
      <PageHeader
        title={merchant.name}
        media={
          <Avatar size="xl" shape="square">
            <AvatarFallback>{initials(merchant.name)}</AvatarFallback>
          </Avatar>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="#" onClick={(e) => e.preventDefault()} title="Opens the VisionWeb risk report">
                VW Risk Report <ExternalLink />
              </a>
            </Button>
            {/* The page's main actions, last: work the merchant, one decision for all its Mastercard alerts today (none
                while someone else holds it); or, for a merchant only VisionWeb alerted on, go to VisionWeb, where it is
                worked (a demo link, as elsewhere). */}
            {mcAlert ? (
              <WorkActions mid={mid} />
            ) : (
              vwAlert && (
                <Button asChild>
                  <a href="#" onClick={(e) => e.preventDefault()} title="Opens this merchant in VisionWeb">
                    Open in VisionWeb
                    <ExternalLink data-icon="inline-end" />
                  </a>
                </Button>
              )
            )}
          </>
        }
        menu={paneOpen && <PaneClose label="Close Merchant" onClick={() => router.push(caseHref(paneOpen.mid, paneOpen.id, queueId))} />}
        properties={[
          // The merchant's work, first among its facts, read at a glance: its Work Status, with a lock while someone holds
          // it. Who holds it is the lock's and the banner's to say, so there is no Assignee.
          // For a merchant only VisionWeb alerted on, it is
          // VisionWeb's: Open in VisionWeb, the page's main action, says so.
          !!work && [
            "Work Status",
            <WorkStatusBadge key="work" work={work} />,
          ],
          ["MID", merchant.mid],
          // The code alone, to keep the header short: its category and the boarding date are in Account Details.
          ["MCC", merchant.mcc],
          ["DBA", merchant.dba],
          ["Processor", merchant.processor],
        ]}
      />
      {/* While someone else holds the merchant, the page says who, under its header: in Titan, or, for a merchant only
          VisionWeb alerted on, in VisionWeb. */}
      <WorkLockBanner work={work} system={mcAlert ? "Mastercard" : "VisionWeb"} />

      {/* A main column and a side column (9/3), each card at its own height: the MC Score, the alerts and the
          transactions in the main column, wide so its tables show more; the merchant's facts and its notes in the side
          column. The columns share no row, so no card is stretched to match another and none holds an empty band. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-page-lg:grid-cols-12">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-page-lg:col-span-9">
          <McScoreCard merchant={merchant} />
          <AlertStatusCard merchant={merchant} />
          {/* The merchant's cases and its transactions, a tab each, under its alerts. */}
          <TransactionsAndCasesCard merchant={merchant} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-page-lg:col-span-3">
          <MerchantInfoCard merchant={merchant} />
          <MerchantNotes mid={merchant.mid} />
        </div>
      </div>
    </>
  )
}

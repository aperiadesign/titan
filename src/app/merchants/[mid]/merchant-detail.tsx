"use client"

import * as React from "react"
import { ExternalLink, Store } from "lucide-react"

import { Avatar, AvatarFallback, Button, PageHeader } from "aperia-ds5"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "aperia-ds5"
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
import { ReasonPattern, reasonPattern } from "@/components/titan/reason-code"
import { McScoreCard } from "@/components/titan/mc-score-card"
import { MerchantInfoCard } from "@/components/titan/merchant-info-card"
import { MerchantNotes } from "@/components/titan/merchant-notes"
import { MerchantCases } from "@/components/titan/merchant-cases"
import { PeriodSelect, ViolationHistory, type Period } from "@/components/titan/violation-history"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { openVisionWeb } from "@/components/titan/links"
import { useReportDay, useTitan } from "@/lib/store"
import { alertsForMerchant, allAlertsForMerchant, getMerchant, maskAccount, transactionsFor, type Merchant } from "@/lib/data"
import { Amount } from "@/components/titan/numbers"
import { aToZ } from "@/lib/filter-order"


/** "06:12 PM" as minutes after midnight, so times sort in the order of the day. */
function minutesOf(time: string) {
  const [, h, m, ap] = time.match(/(\d+):(\d+)(?::\d+)?\s*(AM|PM)/i) ?? []
  if (!h) return 0
  return ((Number(h) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m)
}


/**
 * Parameter Violation History in its own card: the merchant's alerts over the period, each opening its DQ Details. It
 * is the one place to see everything the merchant violated, so there is no Violated Parameters tab (the doc's change
 * requests). The period scopes the list, so it sits in the card's header, never in a toolbar (owner, 2026-12-07, with
 * aperia-ds5; scripts/range-placement.test.mjs). One day, the Report Date, opens first.
 */
function ViolationHistoryCard({ merchant }: { merchant: Merchant }) {
  const [period, setPeriod] = React.useState<Period>("1")
  return (
    // aperia-ds5's titled card, the table straight under its header. A list's controls sit 16px above its headings (Data
    // Table: the title, the toolbar and the headings 16px apart). The period is in the header, where CardAction lets a
    // 32px control overhang the title's line by 4px, so the header takes 4px more below to keep it 16px from them.
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-4 pb-5">
        <CardTitle>Parameter Violation History</CardTitle>
        <CardAction className="ml-auto flex items-center gap-2 self-center">
          <PeriodSelect value={period} onChange={setPeriod} />
        </CardAction>
      </CardHeader>
      {/* A new period starts on its first page. */}
      <ViolationHistory key={period} merchant={merchant} period={period} />
    </Card>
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

const Dash = () => <span className="text-muted-foreground">—</span>
const nums = (v: React.ReactNode) => <span className="tabular-nums">{v}</span>

/**
 * VisionWeb's Transaction History columns, in its order (the doc's change requests), then Mastercard's: the file, the
 * post-transaction score and the reason code. Visa, Discover and Amex transactions have no Mastercard score or reason
 * code, so theirs read —.
 */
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
  { id: "account", accessorFn: (t) => t.account, header: "Account Number", cell: ({ row }) => nums(row.original.account) },
  { id: "bin", accessorFn: (t) => t.bin, header: "BIN", cell: ({ row }) => nums(row.original.bin) },
  { id: "uses", accessorFn: (t) => t.accountUses, header: "Times Account Used", meta: { align: "right" }, cell: ({ row }) => nums(row.original.accountUses) },
  { id: "expiration", accessorFn: (t) => t.expiration, header: "Expiration Date", cell: ({ row }) => nums(row.original.expiration) },
  { id: "type", accessorFn: (t) => t.type, header: "Transaction Type" },
  { id: "amount", accessorFn: (t) => t.amount, header: "Transaction Amount", meta: { align: "right" }, cell: ({ row }) => <Amount value={row.original.amount} /> },
  { id: "match", accessorFn: (t) => t.match, header: "Match" },
  { id: "adf", accessorFn: (t) => t.adf, header: "A/D/F" },
  { id: "rc", accessorFn: (t) => t.responseCode, header: "Response Code", meta: { align: "right" }, cell: ({ row }) => nums(row.original.responseCode) },
  { id: "auth", accessorFn: (t) => t.authCode ?? "", header: "Authorization Code", cell: ({ row }) => (row.original.authCode ? nums(row.original.authCode) : <Dash />) },
  { id: "avs", accessorFn: (t) => t.avs, header: "AVS" },
  { id: "cvv", accessorFn: (t) => t.cvv, header: "CVV" },
  { id: "keyed", accessorFn: (t) => t.keyed, header: "Keyed" },
  { id: "emv", accessorFn: (t) => t.emv, header: "EMV" },
  { id: "settled", accessorFn: (t) => t.settled, header: "Settled" },
  { id: "file", accessorFn: (t) => t.fileSource, header: "File Source" },
  { id: "score", accessorFn: (t) => t.score ?? -1, header: "Post-Txn Score", meta: { align: "right" }, cell: ({ row }) => (row.original.score === null ? <Dash /> : nums(row.original.score)) },
  // As Alerted Merchants reads it (owner, 2026-12-10): the pattern, then the code opening Mastercard's description. It
  // sorts and filters by pattern.
  { id: "reason", accessorFn: (t) => reasonPattern(t.reasonCode ?? ""), header: "MC Reason Code", meta: { cellClassName: "min-w-[380px]" }, cell: ({ row }) => (row.original.reasonCode ? <ReasonPattern code={row.original.reasonCode} /> : <Dash />) },
]

/**
 * The merchant's transactions, a long list analysts search and narrow: the list toolbar (search, Filter and Sort), the
 * table with sorting headings, and its pager (Data Table: DataTableToolbar, then DataTableContent with card={false} and
 * DataTablePagination as its footer). A tab's body in Transactions and Cases: no card of its own.
 */
function TransactionHistory({ merchant, days }: { merchant: Merchant; days: TxnDays }) {
  const reportDay = useReportDay()
  const { fullAccountNumbers } = useTitan()
  // The period's days, counted back from the Report Date: 1 is the Report Date alone. Account numbers are masked unless
  // the user's VisionWeb role shows them in full, so search finds only the digits the user sees.
  const all = React.useMemo(() => {
    const end = toDate(reportDay).getTime()
    const start = end - (Number(days) - 1) * 24 * 60 * 60 * 1000
    return transactionsFor(merchant)
      .filter((t) => {
        const at = toDate(t.reportDate).getTime()
        return at >= start && at <= end
      })
      .map((t) => (fullAccountNumbers ? t : { ...t, account: maskAccount(t.account) }))
  }, [merchant, days, reportDay, fullAccountNumbers])
  const table = useDataTable({ columns: TXN_COLUMNS, data: all })
  // Each filter compares its column's value: list choices from the merchant's own transactions, numbers as numbers.
  const fields = React.useMemo<FilterField<Txn>[]>(
    () => [
      { id: "report", label: "Report Date", type: "day", read: (t) => toDate(t.reportDate) },
      { id: "date", label: "Transaction Date and Time", type: "day", read: (t) => toDate(t.dateTime) },
      { id: "card", label: "Card Type", type: "enum", options: values(all, (t) => t.card), read: (t) => t.card },
      { id: "country", label: "Country", type: "enum", options: values(all, (t) => t.country), read: (t) => t.country },
      { id: "type", label: "Transaction Type", type: "enum", options: values(all, (t) => t.type), read: (t) => t.type },
      { id: "adf", label: "A/D/F", type: "enum", options: values(all, (t) => t.adf), read: (t) => t.adf },
      { id: "keyed", label: "Keyed", type: "enum", options: values(all, (t) => t.keyed), read: (t) => t.keyed },
      { id: "emv", label: "EMV", type: "enum", options: values(all, (t) => t.emv), read: (t) => t.emv },
      { id: "settled", label: "Settled", type: "enum", options: values(all, (t) => t.settled), read: (t) => t.settled },
      { id: "amount", label: "Transaction Amount", type: "money", read: (t) => t.amount },
      { id: "score", label: "Post-Txn Score", type: "number", nullable: true, read: (t) => t.score },
      { id: "rc", label: "Response Code", type: "text", read: (t) => t.responseCode },
      { id: "file", label: "File Source", type: "enum", options: values(all, (t) => t.fileSource), read: (t) => t.fileSource },
      { id: "reason", label: "MC Reason Code", type: "enum", nullable: true, options: values(all.filter((t) => t.reasonCode), (t) => reasonPattern(t.reasonCode!)), read: (t) => (t.reasonCode ? reasonPattern(t.reasonCode) : null) },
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
          filters={{ fields: aToZ(fields) }}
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

/** Transaction History's periods: 1 day, the Report Date, opens first (loading 90 days at once was too much). */
const TXN_DAYS = ["1", "3", "7"] as const
type TxnDays = (typeof TXN_DAYS)[number]

/**
 * The merchant's cases and its transactions in one card, as Alerts holds its three lists: the tabs under the title
 * (Card: tabs go inside the card), the chosen tab's list straight in the card to its edges. Transaction History opens first.
 */
function TransactionsAndCasesCard({ merchant }: { merchant: Merchant }) {
  const [tab, setTab] = React.useState<RecordTab>("transactions")
  const [days, setDays] = React.useState<TxnDays>("1")
  return (
    // No gap of the card's own between its parts, as Alerts: each list's toolbar holds its own space.
    <Card className="gap-0">
      <CardHeader>
        <CardTitle>Transactions and Cases</CardTitle>
      </CardHeader>
      {/* Transaction History's period scopes its list, so it sits at the end of the tabs row that heads it, with that tab
          only, as Parameter Violation History's sits in its header; full width under the tabs on a phone. */}
      <CardContent className="flex flex-col gap-2 pt-4 md:flex-row md:items-center md:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as RecordTab)}>
          <TabsList>
            <TabsTrigger value="transactions">Transaction History</TabsTrigger>
            <TabsTrigger value="cases">Cases</TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "transactions" && <PeriodSelect value={days} onChange={(p) => setDays(p as TxnDays)} periods={TXN_DAYS} className="max-md:w-full" />}
      </CardContent>
      {tab === "transactions" ? <TransactionHistory key={days} merchant={merchant} days={days} /> : <MerchantCases mid={merchant.mid} />}
    </Card>
  )
}

export function MerchantDetail({ mid }: { mid: string }) {
  const merchant = getMerchant(mid)!
  const { merchantWork } = useTitan()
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
      <PageHeader
        title={merchant.name}
        // What the page is, under the merchant's name, as a detection queue's page names its kind under its name.
        subtitle="Merchant Details"
        media={
          // A merchant has no picture: the store, as Alerted Merchants' in the sidebar, says what kind of page this is
          // (owner, 2026-12-18), in place of the initials.
          <Avatar size="xl" shape="square">
            <AvatarFallback>
              <Store />
            </AvatarFallback>
          </Avatar>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="#" onClick={openVisionWeb()} title="Opens the VisionWeb risk report in a new window">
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
                  <a href="#" onClick={openVisionWeb()} title="Opens this merchant in VisionWeb in a new window">
                    Open in VisionWeb
                    <ExternalLink data-icon="inline-end" />
                  </a>
                </Button>
              )
            )}
          </>
        }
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
          <ViolationHistoryCard merchant={merchant} />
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

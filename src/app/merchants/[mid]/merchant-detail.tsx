"use client"

import * as React from "react"
import { CircleHelp, ExternalLink } from "lucide-react"

import { Avatar, AvatarFallback, Button, PageHeader } from "aperia-ds5"
import { Card, CardAction, CardHeader, CardTitle } from "aperia-ds5"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import type { SortField } from "aperia-ds5/list"
import { useHeadingSort } from "@/components/titan/heading-sort"
import { DispositionControl } from "@/components/titan/disposition-control"
import { McScoreCard } from "@/components/titan/mc-score-card"
import { MerchantNotes } from "@/components/titan/merchant-notes"
import { DqDetailsLink, QueueLink } from "@/components/titan/links"
import { GridFooter, usePaging } from "@/components/titan/grid-footer"
import { AlertHistory, NoRows, RangeSelect, TodaysCycles, type Range } from "@/components/titan/alert-activity"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { useTitan } from "@/lib/store"
import { REPORT_DATE, alertsForMerchant, MC_REASON_CODES, getMerchant, getQueue, transactionsFor, type Merchant } from "@/lib/data"
import { Amount } from "@/components/titan/numbers"

type MerchantAlert = ReturnType<typeof alertsForMerchant>[number]

/** "06:12 PM" as minutes after midnight, so times sort in the order of the day. */
function minutesOf(time: string) {
  const [, h, m, ap] = time.match(/(\d+):(\d+)(?::\d+)?\s*(AM|PM)/i) ?? []
  if (!h) return 0
  return ((Number(h) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m)
}

const WORK_ORDER = ["unworked", "wip", "worked"]

type AlertTab = "status" | "cycles" | "history"

/**
 * Alert Status, Today's Cycles and Alert History in one card: the tabs head the card, Alert History's range sits at the
 * header's end, and the chosen tab's table runs straight in the card to its edges.
 */
function AlertStatusCard({ merchant }: { merchant: Merchant }) {
  const [tab, setTab] = React.useState<AlertTab>("status")
  const [range, setRange] = React.useState<Range>("90")
  return (
    <Card>
      <CardHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as AlertTab)}>
          <TabsList>
            <TabsTrigger value="status">Alert Status</TabsTrigger>
            <TabsTrigger value="cycles">Today&apos;s Cycles</TabsTrigger>
            <TabsTrigger value="history">Alert History</TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "history" && (
          <CardAction>
            <RangeSelect value={range} onChange={setRange} />
          </CardAction>
        )}
      </CardHeader>
      {tab === "status" ? <AlertStatusTable merchant={merchant} /> : tab === "cycles" ? <TodaysCycles merchant={merchant} /> : <AlertHistory merchant={merchant} range={range} />}
    </Card>
  )
}

/** The merchant's alert in each detection queue, with its disposition and what it violated. */
function AlertStatusTable({ merchant }: { merchant: Merchant }) {
  const { statuses } = useTitan()
  const all = React.useMemo(() => alertsForMerchant(merchant.mid), [merchant.mid])
  const fields = React.useMemo<SortField<MerchantAlert>[]>(
    () => [
      { value: "disposition", label: "Disposition", read: (a) => WORK_ORDER.indexOf(statuses[a.id].status) },
      { value: "report", label: "Report Date", read: () => REPORT_DATE },
      { value: "alerted", label: "Last Alerted", starts: "desc", read: (a) => minutesOf(a.time) },
      { value: "queue", label: "Queue", read: (a) => getQueue(a.queueId)?.name ?? "" },
      { value: "violated", label: "MC Signals", read: (a) => a.violated.join(",") },
    ],
    [statuses]
  )
  const { sorted, head } = useHeadingSort(all, fields)
  const { rows: alerts, pager } = usePaging(sorted)
  return sorted.length === 0 ? (
        <NoRows title="No Alerts" />
      ) : (
        <div className="flex flex-col">
        <Table>
          <TableHeader>
            <TableRow>
              {head("disposition", "w-[160px]")}
              {head("report", "w-[140px]")}
              {head("alerted", "w-[220px]")}
              {head("queue")}
              {head("violated", "w-[200px]")}
            </TableRow>
          </TableHeader>
          <TableBody>
            {alerts.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <DispositionControl alertId={a.id} />
                </TableCell>
                <TableCell>{REPORT_DATE}</TableCell>
                <TableCell>{`${REPORT_DATE} ${a.time}`}</TableCell>
                <TableCell>
                  <QueueLink queueId={a.queueId} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <span>{a.violated.join(", ")}</span>
                    <DqDetailsLink mid={merchant.mid} merchantName={merchant.name} queueId={a.queueId} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <GridFooter {...pager} noun={["alert", "alerts"]} />
        </div>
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

// Amounts and scores start at the largest; the newest transaction comes first.
const TXN_SORT: SortField<Txn>[] = [
  { value: "report", label: "Report Date", starts: "desc", read: (t) => t.reportDate },
  { value: "date", label: "Transaction Date", starts: "desc", read: (t) => t.dateTime },
  { value: "card", label: "Card Type", read: (t) => t.card },
  { value: "country", label: "Country", read: (t) => t.country },
  { value: "account", label: "Account Number", read: (t) => t.account },
  { value: "bin", label: "BIN", read: (t) => t.bin },
  { value: "type", label: "Transaction Type", read: (t) => t.type },
  { value: "amount", label: "Transaction Amount", starts: "desc", read: (t) => t.amount },
  { value: "rc", label: "Response Code", read: (t) => t.responseCode },
  { value: "file", label: "File Source", read: (t) => t.fileSource },
  { value: "score", label: "Post-Txn Score", starts: "desc", read: (t) => t.score },
  { value: "reason", label: "MC Reason Code", read: (t) => t.reasonCode },
]

const TXN_NOUN = ["transaction", "transactions"] as const

function TransactionHistory({ merchant }: { merchant: Merchant }) {
  const all = React.useMemo(() => transactionsFor(merchant), [merchant])
  const { sorted, head } = useHeadingSort(all, TXN_SORT)
  const { rows, pager } = usePaging(sorted)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      {all.length === 0 ? (
        <NoRows title="No Transactions" />
      ) : (
        <div className="flex flex-col">
          <Table>
            <TableHeader>
              <TableRow>
                {head("report")}
                {head("date")}
                {head("card")}
                {head("country")}
                {head("account")}
                {head("bin")}
                {head("type")}
                {head("amount", "text-right")}
                {head("rc", "text-right")}
                {head("file")}
                {head("score", "text-right")}
                {head("reason", "text-right")}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t, i) => (
                <TableRow key={`${t.dateTime}-${i}`}>
                  <TableCell>{t.reportDate}</TableCell>
                  <TableCell>{t.dateTime.slice(0, 10)}</TableCell>
                  <TableCell>{t.card}</TableCell>
                  <TableCell>{t.country}</TableCell>
                  <TableCell className="tabular-nums">{t.account}</TableCell>
                  <TableCell className="tabular-nums">{t.bin}</TableCell>
                  <TableCell>{t.type}</TableCell>
                  <TableCell className="text-right"><Amount value={t.amount} /></TableCell>
                  <TableCell className="text-right tabular-nums">{t.responseCode}</TableCell>
                  <TableCell>{t.fileSource}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.score}</TableCell>
                  <TableCell className="text-right">
                    <ReasonCode code={t.reasonCode} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <GridFooter {...pager} noun={TXN_NOUN} />
        </div>
      )}
    </Card>
  )
}

export function MerchantDetail({ mid }: { mid: string }) {
  const merchant = getMerchant(mid)!

  return (
    <>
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
          </>
        }
        properties={[
          ["MID", merchant.mid],
          ["MCC", `${merchant.mcc} ${merchant.mccDescription}`],
          ["Boarded", merchant.boarded],
          ["DBA", merchant.dba],
          ["Processor", merchant.processor],
        ]}
      />

      <McScoreCard merchant={merchant} />
      {/* 9/3: the merchant's alerts and transactions in the main column, its notes beside them. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-page-lg:grid-cols-12">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-page-lg:col-span-9">
          <AlertStatusCard merchant={merchant} />
          <TransactionHistory merchant={merchant} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-page-lg:col-span-3">
          <MerchantNotes mid={merchant.mid} />
        </div>
      </div>
    </>
  )
}

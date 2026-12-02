"use client"

import * as React from "react"
import { Inbox } from "lucide-react"

import { Badge, CardContent } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "aperia-ds5"
import type { SortField } from "aperia-ds5/list"
import { alertsForMerchant, getQueue, merchantAlertHistoryFor, merchantCyclesFor, type Merchant } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { STATUS_BADGE, STATUS_LABEL, StatusIcon } from "./badges"
import { useHeadingSort } from "./heading-sort"
import { OpenInVisionWeb, QueueLink } from "./links"
import { GridFooter, usePaging } from "./grid-footer"

/** An empty table's place in a card: an icon and "No [Items]". */
export function NoRows({ title }: { title: string }) {
  return (
    <CardContent>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </CardContent>
  )
}

const queueName = (id: string) => getQueue(id)?.name ?? ""

type Cycle = ReturnType<typeof merchantCyclesFor>[number]
type HistoryRow = ReturnType<typeof merchantAlertHistoryFor>[number]

const CYCLE_SORT: SortField<Cycle>[] = [
  { value: "time", label: "Time", read: (r) => r.cycle },
  { value: "cycle", label: "MC File Cycle", read: (r) => r.cycle },
  { value: "queue", label: "Queue", read: (r) => queueName(r.queueId) },
  { value: "violated", label: "MC Parameters", read: (r) => r.violated.join(",") },
  { value: "score", label: "MC Score", read: (r) => r.score },
]

const HISTORY_SORT: SortField<HistoryRow>[] = [
  { value: "date", label: "Date and Time", read: (r) => -r.daysAgo },
  { value: "queue", label: "Queue", read: (r) => queueName(r.queueId) },
  { value: "kind", label: "Alert/Re-Alert", read: (r) => r.kind },
  { value: "params", label: "Parameter", read: (r) => r.params.join(",") },
  { value: "status", label: "Work Status", read: (r) => r.status },
]

/** The merchant's cycles today that alerted, one row per cycle and detection queue, straight in its card. */
export function TodaysCycles({ merchant }: { merchant: Merchant }) {
  const all = React.useMemo(() => merchantCyclesFor(merchant), [merchant])
  const { sorted, head } = useHeadingSort(all, CYCLE_SORT)
  const { rows, pager } = usePaging(sorted)
  if (sorted.length === 0) return <NoRows title="No Cycles" />
  return (
    <div className="flex flex-col">
    <Table>
      <TableHeader>
        <TableRow>
          {head("time")}
          {head("cycle")}
          {head("queue")}
          {head("violated")}
          {head("score", "text-right")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((c) => (
          <TableRow key={`${c.cycle}-${c.queueId}`}>
            <TableCell>{c.time}</TableCell>
            <TableCell>{c.cycle}</TableCell>
            <TableCell>
              <QueueLink queueId={c.queueId} />
            </TableCell>
            <TableCell>{c.violated.join(", ")}</TableCell>
            <TableCell className="text-right tabular-nums">{c.score}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    <GridFooter {...pager} />
    </div>
  )
}

export const RANGES = { "90": "Last 90 Days", "180": "Last 180 Days", "365": "Last 12 Months" } as const
export type Range = keyof typeof RANGES

/** Alert History's range, at the end of its card's header. */
export function RangeSelect({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Range)}>
      <SelectTrigger className="w-[160px]" aria-label="Range">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(RANGES).map(([k, v]) => (
          <SelectItem key={k} value={k}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** The merchant's alerts and re-alerts over the range, one row per parameter, straight in its card. */
export function AlertHistory({ merchant, range }: { merchant: Merchant; range: Range }) {
  const { statuses } = useTitan()
  // Built once per merchant and statuses, so the rows keep their identity and the page holds between renders.
  const all = React.useMemo(() => {
    const alerts = alertsForMerchant(merchant.mid)
    return merchantAlertHistoryFor(merchant, (queueId) => statuses[alerts.find((a) => a.queueId === queueId)!.id].status)
  }, [merchant, statuses])
  const inRange = React.useMemo(() => all.filter((r) => r.daysAgo <= Number(range)), [all, range])
  const { sorted, head } = useHeadingSort(inRange, HISTORY_SORT)
  const { rows, pager } = usePaging(sorted)
  // The actions column only when a row in the range has an action (a VisionWeb alert's Open in VisionWeb), checked over
  // every page, so it does not come and go as users page.
  const isVisionWeb = (r: HistoryRow) => getQueue(r.queueId)?.source === "VisionWeb"
  const hasActions = sorted.some(isVisionWeb)
  if (sorted.length === 0) return <NoRows title="No Alerts" />
  return (
    <div className="flex flex-col">
    <Table>
      <TableHeader>
        <TableRow>
          {head("date")}
          {head("queue")}
          {head("kind")}
          {head("params")}
          {head("status")}
          {/* The row's action, kept at the right edge, as on Alert Status. */}
          {hasActions && (
            <TableHead pinned="end">
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={`${r.dateTime}-${r.queueId}-${r.params.join()}`}>
            <TableCell>{r.dateTime}</TableCell>
            <TableCell>
              <QueueLink queueId={r.queueId} />
            </TableCell>
            <TableCell>{r.kind}</TableCell>
            <TableCell>{r.params[0]}</TableCell>
            <TableCell>
              <Badge className={STATUS_BADGE[r.status]}>
                <StatusIcon status={r.status} />
                {STATUS_LABEL[r.status]}
              </Badge>
            </TableCell>
            {hasActions && (
              <TableCell pinned="end" className="text-right">
                {/* A VisionWeb queue's alert is worked in VisionWeb; a Mastercard one is worked here. */}
                {isVisionWeb(r) && <OpenInVisionWeb queueId={r.queueId} />}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
    <GridFooter {...pager} />
    </div>
  )
}

"use client"

import * as React from "react"

import { ListPager, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "aperia-ds5"
import { allAlertsForMerchant, type Merchant } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { cn } from "@/lib/utils"
import { violationHistoryFor } from "@/lib/violation-history"
import { NoRows } from "./alert-activity"
import { DqDetailsLink, QueueLink } from "./links"
import { PersonName } from "./person"
import { WorkStatusBadge } from "./work-actions"

/** How far back Parameter Violation History reaches, in days counted back from the Report Date. */
export const PERIODS = ["1", "3", "7", "15", "30", "60"] as const
export type Period = (typeof PERIODS)[number]
const periodLabel = (p: string) => (p === "1" ? "1 Day" : `${p} Days`)

/**
 * The period scopes the list, it does not filter it: it sits in the card's header, at the end of the row that heads the
 * list (owner, 2026-12-07, with aperia-ds5; scripts/range-placement.test.mjs).
 */
export function PeriodSelect<P extends string = Period>({
  value,
  onChange,
  periods = PERIODS as unknown as readonly P[],
  className,
}: {
  value: P
  onChange: (p: P) => void
  /** The choices, in days; Parameter Violation History's by default. */
  periods?: readonly P[]
  className?: string
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as P)}>
      <SelectTrigger className={cn("w-[120px]", className)} aria-label="Period">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {periods.map((p) => (
          <SelectItem key={p} value={p}>
            {periodLabel(p)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const Dash = () => <span className="text-muted-foreground">—</span>

const PAGE_SIZE = 10

/**
 * Parameter Violation History: every detection queue alert on the merchant over the period, newest first, one row each
 * (owner, 2026-12-18). Its parameters are one count button, as on Alerted Merchants, that opens DQ Details on that alert
 * alone, at its own date and time; the parameters' values live there, not in this list. Paged by alert.
 */
export function ViolationHistory({ merchant, period }: { merchant: Merchant; period: Period }) {
  const { statuses } = useTitan()
  const all = React.useMemo(() => {
    const alerts = allAlertsForMerchant(merchant.mid)
    return violationHistoryFor(merchant, (queueId) => statuses[alerts.find((a) => a.queueId === queueId)?.id ?? ""] ?? { status: "unworked" })
  }, [merchant, statuses])
  const records = React.useMemo(() => all.filter((r) => r.daysAgo < Number(period)), [all, period])
  const [page, setPage] = React.useState(1)
  if (records.length === 0) return <NoRows title="No Alerts" />
  const shown = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div className="flex flex-col">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Alert Date and Time</TableHead>
            <TableHead>Detection Queue</TableHead>
            <TableHead>Alert Type</TableHead>
            <TableHead>Parameters</TableHead>
            <TableHead>Report Date</TableHead>
            <TableHead>Work Status</TableHead>
            <TableHead>Disposition</TableHead>
            <TableHead>Worked on</TableHead>
            <TableHead>Worked by</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((r) => (
            <TableRow key={r.key}>
              <TableCell className="tabular-nums">{r.alertedOn}</TableCell>
              <TableCell>
                <QueueLink queueId={r.queueId} />
              </TableCell>
              <TableCell>{r.kind}</TableCell>
              <TableCell>
                <DqDetailsLink
                  mid={merchant.mid}
                  merchantName={merchant.name}
                  queueId={r.queueId}
                  codes={r.parameters.map((p) => p.code)}
                  view={{ codes: r.parameters.map((p) => p.code), when: r.alertedOn, kind: r.kind }}
                />
              </TableCell>
              <TableCell className="tabular-nums">{r.reportDate}</TableCell>
              <TableCell>
                <WorkStatusBadge work={{ status: r.status, assignee: r.userName }} />
              </TableCell>
              <TableCell>{r.dispositions?.length ? r.dispositions.join(", ") : <Dash />}</TableCell>
              <TableCell className="tabular-nums">{r.workedOn ?? <Dash />}</TableCell>
              <TableCell>{r.userName ? <PersonName name={r.userName} /> : <Dash />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ListPager page={page} total={records.length} pageSize={PAGE_SIZE} onPageChange={setPage} className="border-t px-4 py-3" />
    </div>
  )
}

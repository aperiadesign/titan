"use client"

import * as React from "react"
import Link from "next/link"

import { Badge, Button } from "aperia-ds5"
import { Card, CardHeader } from "aperia-ds5"
import { Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "aperia-ds5"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "aperia-ds5"
import { RecordLink } from "aperia-ds5/data-table"
import type { SortField } from "aperia-ds5/list"
import { PARAMETERS, REPORT_DATE, alertsForMerchant, getMerchant, violatedParamsFor, vwParamsFor, type Merchant, type ViolatedParam, type VwParam } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { NoRows } from "./alert-activity"
import { STATUS_BADGE, STATUS_LABEL, StatusIcon } from "./badges"
import { useHeadingSort } from "./heading-sort"
import { QueueLink } from "./links"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs">{label}</span>
      <div className="text-sm">{children}</div>
    </div>
  )
}

const VIOLATED_SORT: SortField<ViolatedParam>[] = [
  { value: "parameter", label: "MC Signal", read: (r) => r.code },
  { value: "configuration", label: "Configuration", read: (r) => r.configured },
  { value: "actual", label: "Actual", read: (r) => r.actual },
  { value: "next", label: "Next Re-Alert", read: (r) => r.nextReAlert ?? "" },
]

/** The parameters this detection queue alerted on, each with the queue's configuration for it. */
function ViolatedParameters({ merchant, queueId }: { merchant: Merchant; queueId: string }) {
  const all = React.useMemo(() => violatedParamsFor(merchant, queueId), [merchant, queueId])
  const { sorted: rows, head } = useHeadingSort(all, VIOLATED_SORT)
  if (rows.length === 0) return <NoRows title="No MC Signals" />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {head("parameter")}
          {head("configuration")}
          {head("actual")}
          {head("next")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.code}>
            <TableCell>
              <div>{r.code}</div>
              <div className="text-muted-foreground text-xs">{PARAMETERS[r.code].name}</div>
            </TableCell>
            <TableCell>{r.configured}</TableCell>
            <TableCell>{r.actual}</TableCell>
            <TableCell>{r.nextReAlert ?? <span className="text-muted-foreground">—</span>}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

const VW_SORT: SortField<VwParam>[] = [
  { value: "parameter", label: "Parameter", read: (r) => r.code },
  { value: "configuration", label: "Configuration", read: (r) => r.configured },
  { value: "actual", label: "Actual", read: (r) => r.actual },
]

/** The VisionWeb parameters that alerted on the merchant, beside the queue's MC Signals. */
function VisionWebParameters({ mid }: { mid: string }) {
  const all = React.useMemo(() => vwParamsFor(mid), [mid])
  const { sorted: rows, head } = useHeadingSort(all, VW_SORT)
  if (rows.length === 0) return <NoRows title="No VW Parameters" />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {head("parameter")}
          {head("configuration")}
          {head("actual")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.code}>
            <TableCell>
              <div>{r.code}</div>
              <div className="text-muted-foreground text-xs">{r.name}</div>
            </TableCell>
            <TableCell>{r.configured}</TableCell>
            <TableCell>{r.actual}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Why the merchant alerted, in one card: the queue's MC Signals and VisionWeb's parameters as two tabs at its head, the
 *  chosen tab's table straight in the card. */
function WhyCard({ merchant, queueId }: { merchant: Merchant; queueId: string }) {
  const [tab, setTab] = React.useState<"mc" | "vw">("mc")
  return (
    <Card>
      <CardHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as "mc" | "vw")}>
          <TabsList>
            <TabsTrigger value="mc">MC Signals</TabsTrigger>
            <TabsTrigger value="vw">VW Parameters</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      {tab === "mc" ? <ViolatedParameters merchant={merchant} queueId={queueId} /> : <VisionWebParameters mid={merchant.mid} />}
    </Card>
  )
}

/** DQ Details for one merchant in one detection queue: why the queue alerted, parameter by parameter. */
export function DqDetailsDialog() {
  const { dqMid, dqQueueId, closeDqDetails, statuses } = useTitan()
  const merchant = dqMid ? getMerchant(dqMid) : undefined
  const alert = merchant && dqQueueId ? alertsForMerchant(merchant.mid).find((a) => a.queueId === dqQueueId) : undefined
  const workStatus = alert ? statuses[alert.id].status : "unworked"

  return (
    <Dialog open={!!merchant && !!alert} onOpenChange={(o) => !o && closeDqDetails()}>
      {merchant && alert && (
        <DialogContent size="xl">
          <DialogHeader>
            <DialogTitle>DQ Details</DialogTitle>
            <DialogDescription className="sr-only">MC signals for {merchant.name} in this queue</DialogDescription>
          </DialogHeader>

          <div className="bg-muted grid gap-4 rounded-lg p-4 sm:grid-cols-3">
            <Field label="Merchant Name">
              <RecordLink asChild>
                <Link href={`/merchants/${merchant.mid}`} onClick={closeDqDetails}>
                  {merchant.name}
                </Link>
              </RecordLink>
            </Field>
            <Field label="MID">{merchant.mid}</Field>
            <Field label="Queue">
              <QueueLink queueId={alert.queueId} onClick={closeDqDetails} />
            </Field>
            <Field label="Work Status">
              <Badge className={STATUS_BADGE[workStatus]}>
                <StatusIcon status={workStatus} />
                {STATUS_LABEL[workStatus]}
              </Badge>
            </Field>
            <Field label="Last Alerted">{`${REPORT_DATE} ${alert.time}`}</Field>
          </div>

          <WhyCard key={`${merchant.mid}-${alert.queueId}`} merchant={merchant} queueId={alert.queueId} />

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

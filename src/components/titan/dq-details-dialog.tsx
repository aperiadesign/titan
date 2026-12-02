"use client"

import * as React from "react"

import { Button, Card } from "aperia-ds5"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "aperia-ds5"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "aperia-ds5"
import { REPORT_DATE, alertKind, allAlertsForMerchant, getMerchant, getQueue } from "@/lib/data"
import { mcDqParameters, vwDqParameters, type DqParameter } from "@/lib/dq-checks"
import { useTitan } from "@/lib/store"
import { ResultBadge } from "./badges"
import { ParameterHelp } from "./parameter-help"
import { NoRows } from "./alert-activity"
import { QueueSourceLogo } from "./vw-logo"

const Dash = () => <span className="text-muted-foreground">—</span>


/** A value with its muted second line, such as a threshold and what it measures. */
function Two({ main, sub }: { main: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <>
      <div>{main}</div>
      {sub && <div className="text-muted-foreground text-xs">{sub}</div>}
    </>
  )
}

/**
 * The parameters that alerted, as the spec's Results tables read: a group row for each parameter (its code and name,
 * what it catches on hover, and its setting with the days it covers), then a row for each check it was tested on. The
 * headings do not sort, so each check stays under its parameter.
 */
function ChecksTable({ parameters, reAlerts }: { parameters: DqParameter[]; reAlerts: "next" | "visionweb" }) {
  if (parameters.length === 0) return <NoRows title="No Parameters" />
  const columns = 5
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Check</TableHead>
          <TableHead>Parameter Value</TableHead>
          <TableHead>Actual</TableHead>
          <TableHead>Result</TableHead>
          {/* Mastercard: where the next re-alert is. VisionWeb: its re-alert indicator or threshold, as VisionWeb sets it. */}
          <TableHead>{reAlerts === "next" ? "Next Re-Alert" : "Re-Alert"}</TableHead>
        </TableRow>
      </TableHeader>
      {parameters.map((p) => (
        <TableBody key={p.code}>
          {/* Data Table's group row: the muted fill, kept under the pointer. */}
          <TableRow className="bg-muted hover:bg-muted">
            <TableCell colSpan={columns} className="text-xs font-medium">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  {p.code} · {p.name}
                  <ParameterHelp code={p.code} />
                </span>
                {(p.setting || p.daysCovered) && (
                  <span className="text-muted-foreground font-normal">
                    {p.setting}
                    {p.daysCovered && ` · ${p.daysCovered} days covered`}
                  </span>
                )}
              </div>
            </TableCell>
          </TableRow>
          {p.checks.map((c) => (
            <TableRow key={c.label}>
              <TableCell>{c.label}</TableCell>
              <TableCell>
                <Two main={c.configured} sub={c.configuredNote} />
              </TableCell>
              <TableCell>{c.actual}</TableCell>
              <TableCell>
                {/* Meeting a check is what alerts, so it reads as Violated, not as a pass. */}
                <ResultBadge violated={c.meets} />
              </TableCell>
              <TableCell>{(reAlerts === "next" ? c.nextReAlert : c.reAlert) ?? <Dash />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      ))}
    </Table>
  )
}

/**
 * DQ Details: why one queue alerted on one merchant, parameter by parameter. It opens from the alert's parameters in a
 * row that already shows the merchant and its status, so it holds only the queue (its title, with its mark), one line
 * naming the merchant and the alert, and the parameters table. A queue alerts on one system's parameters, so a
 * Mastercard queue's lists Mastercard's, and a VisionWeb queue's VisionWeb's, read only.
 */
export function DqDetailsDialog() {
  const { dqMid, dqQueueId, dqView, closeDqDetails } = useTitan()
  const merchant = dqMid ? getMerchant(dqMid) : undefined
  const alert = merchant && dqQueueId ? allAlertsForMerchant(merchant.mid).find((a) => a.queueId === dqQueueId) : undefined
  const queue = alert ? getQueue(alert.queueId) : undefined
  // Opened from one cycle or one past alert: only its parameters, with its own time and kind.
  const only = (list: DqParameter[]) => (dqView?.codes ? list.filter((p) => dqView.codes!.includes(p.code)) : list)
  // Opening focuses Close, not the dialog's first control: that is a parameter's help mark, whose tooltip would open on
  // its own and cover the table.
  const closeRef = React.useRef<HTMLButtonElement>(null)

  return (
    <Dialog open={!!merchant && !!alert} onOpenChange={(o) => !o && closeDqDetails()}>
      {merchant && alert && queue && (
        <DialogContent
          size="xl"
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            closeRef.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QueueSourceLogo queue={queue} />
              {queue.name}
            </DialogTitle>
            <DialogDescription>
              {merchant.name} · {dqView?.kind ?? alertKind(alert)} · {dqView?.when ?? `${REPORT_DATE} ${alert.time}`}
            </DialogDescription>
          </DialogHeader>

          {/* Card: no header, as the dialog's title names the group. */}
          <Card className="gap-0 py-0" key={`${merchant.mid}-${alert.queueId}`}>
            {alert.vwViolated ? (
              <ChecksTable parameters={only(vwDqParameters(alert))} reAlerts="visionweb" />
            ) : (
              <ChecksTable parameters={only(mcDqParameters(merchant, alert))} reAlerts="next" />
            )}
          </Card>

          <DialogFooter>
            <DialogClose asChild>
              <Button ref={closeRef} variant="outline">
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}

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
import { alertKind, allAlertsForMerchant, getMerchant, getQueue, merchantCyclesFor, minutesOf } from "@/lib/data"
import { mcDqParameters, vwDqParameters, type DqParameter } from "@/lib/dq-checks"
import { useReportDay, useTitan } from "@/lib/store"
import { asItRead, fileTypesOf, idOf } from "@/lib/violation-history"
import { ParameterCode } from "./parameter-help"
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

/** One violation of a parameter: the parameter, with its checks, and when it alerted ("10/28/2026 06:12 PM"). */
type Violation = { parameter: DqParameter; when: string }

/**
 * The parameter violations, as the spec's Results tables read: a group row for each violation (its parameter's code and
 * name, with its definition on the help mark, and its setting with the days it covers), then a row for each check.
 * Every row here violated, so there is no pass or fail column. A parameter can alert up to four times a day, once per
 * Mastercard file, so each violation has its own group with its own Alert Date and Time, the most recent first, then by
 * parameter ID. The check column has no visible heading: its rows name themselves. The headings do not sort, so each
 * check stays under its parameter.
 */
function ChecksTable({ violations, reAlerts }: { violations: Violation[]; reAlerts: "next" | "visionweb" }) {
  if (violations.length === 0) return <NoRows title="No Parameters" />
  const columns = 5
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <span className="sr-only">Check</span>
          </TableHead>
          <TableHead>Parameter Value</TableHead>
          <TableHead>Actual</TableHead>
          {/* Mastercard: where the next re-alert is. VisionWeb: its re-alert indicator or threshold, as VisionWeb sets it. */}
          <TableHead>{reAlerts === "next" ? "Next Re-Alert" : "Re-Alert"}</TableHead>
          <TableHead>Alert Date and Time</TableHead>
        </TableRow>
      </TableHeader>
      {violations.map(({ parameter: p, when }) => (
        <TableBody key={`${p.code}-${when}`}>
          {/* Data Table's group row: the muted fill, kept under the pointer. */}
          <TableRow className="bg-muted hover:bg-muted">
            <TableCell colSpan={columns} className="text-xs font-medium whitespace-normal">
              {/* Within the card's visible width, and put while the columns scroll sideways under it, so it wraps on a
                  phone instead of running past the edge: the card is the container (@container), 2rem its cell padding. */}
              <div className="sticky left-4 flex max-w-[calc(100cqw-2rem)] flex-wrap items-center justify-between gap-x-4 gap-y-1">
                {/* Beside the parameter, the files it reads, as VisionWeb's DQ Details shows under File Type (the doc's
                    change requests: every DQ Details column available; owner, 2026-12-18). */}
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <ParameterCode code={p.code} />
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-muted-foreground font-normal">File Type</span>
                    {fileTypesOf(p.code).join(", ")}
                  </span>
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
              <TableCell>{(reAlerts === "next" ? c.nextReAlert : c.reAlert) ?? <Dash />}</TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">{when}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      ))}
    </Table>
  )
}

/**
 * DQ Details: why one detection queue alerted on one merchant, violation by violation. It opens from the alert's
 * parameters in a row that already shows the merchant and its status, so it holds its name, one line naming the
 * detection queue (with its mark), the merchant and the alert, and the violations table. A detection queue alerts on one
 * system's parameters, so a Mastercard one lists Mastercard's, and a VisionWeb one VisionWeb's, read only. The same
 * content wherever it opens, for the Report Date.
 */
export function DqDetailsDialog() {
  const { dqMid, dqQueueId, dqView, closeDqDetails } = useTitan()
  const reportDay = useReportDay()
  const merchant = dqMid ? getMerchant(dqMid) : undefined
  const alert = merchant && dqQueueId ? allAlertsForMerchant(merchant.mid).find((a) => a.queueId === dqQueueId) : undefined
  const queue = alert ? getQueue(alert.queueId) : undefined
  // Opening focuses Close, not the dialog's first control: that is a parameter's help mark, whose tooltip would open on
  // its own and cover the table.
  const closeRef = React.useRef<HTMLButtonElement>(null)

  const violations = React.useMemo<Violation[]>(() => {
    if (!merchant || !alert) return []
    const parameters = alert.vwViolated ? vwDqParameters(alert) : mcDqParameters(merchant, alert)
    const byCode = new Map(parameters.map((p) => [p.code, p]))
    let list: { code: string; when: string }[]
    if (dqView?.when) {
      // Opened from one cycle or one past alert: only its parameters, at its own time.
      list = (dqView.codes ?? parameters.map((p) => p.code)).map((code) => ({ code, when: dqView.when! }))
    } else if (alert.vwViolated) {
      list = alert.vwViolated.map((code) => ({ code, when: `${reportDay} ${alert.time}` }))
    } else {
      // Every time the detection queue's parameters alerted on the Report Date, one per Mastercard file.
      const today = merchantCyclesFor(merchant)
        .filter((c) => c.queueId === alert.queueId)
        .flatMap((c) => c.violated.map((code) => ({ code: code as string, when: `${reportDay} ${c.time}` })))
      list = today.length ? today : alert.violated.map((code) => ({ code, when: `${reportDay} ${alert.time}` }))
    }
    const at = (when: string) => minutesOf(when.slice(-8))
    return list
      .filter((v) => byCode.has(v.code))
      .sort((x, y) => y.when.slice(0, 10).localeCompare(x.when.slice(0, 10)) || at(y.when) - at(x.when) || idOf(x.code) - idOf(y.code))
      .map((v) => ({ parameter: asItRead(byCode.get(v.code)!, merchant.mid, alert.queueId, v.when), when: v.when }))
  }, [merchant, alert, dqView, reportDay])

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
            <DialogTitle>DQ Details</DialogTitle>
            {/* The mark stays beside the first line while the text wraps on a phone. */}
            <DialogDescription className="flex items-start gap-1.5">
              <span className="flex h-lh shrink-0 items-center">
                <QueueSourceLogo queue={queue} />
              </span>
              <span>
                {queue.name} · {merchant.name} · {dqView?.kind ?? alertKind(alert)}
              </span>
            </DialogDescription>
          </DialogHeader>

          {/* Card: no header, as the dialog's title names the group. */}
          <Card className="@container gap-0 py-0" key={`${merchant.mid}-${alert.queueId}`}>
            <ChecksTable violations={violations} reAlerts={alert.vwViolated ? "visionweb" : "next"} />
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

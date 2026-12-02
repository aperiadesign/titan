"use client"

import * as React from "react"

import { Badge } from "aperia-ds5"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "aperia-ds5"
import type { SortField } from "aperia-ds5/list"
import { HeaderSort, useHeadingSort } from "@/components/titan/heading-sort"
import type { QueueSource } from "@/lib/data"
import { parameterName, type DqAssignment } from "@/lib/dq-assignments"
import { ParameterHelp } from "@/components/titan/parameter-help"
import { greenBadge } from "./styles"

/** A value with its grey second line, as every cell in the assignment tables shows it. */
function Two({ main, sub }: { main: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <>
      <div>{main}</div>
      {sub && <div className="text-muted-foreground text-xs">{sub}</div>}
    </>
  )
}

type Filter = DqAssignment["filters"][number]
type Parameter = DqAssignment["parameters"][number]

const FILTER_SORT: SortField<Filter>[] = [
  { value: "filter", label: "Filter", read: (f) => f.filter },
  { value: "rule", label: "Rule", read: (f) => f.rule },
  { value: "value", label: "Value", read: (f) => f.value },
]

/** The parameter columns, in the spec's terms (Mastercard Parameters): the parameter, named for the queue's source,
 * then its Parameter Indicator, Parameter Threshold, Parameter Setting and re-alert increment. */
const parameterSort = (source: QueueSource): SortField<Parameter>[] => [
  { value: "enabled", label: "Enabled", read: (p) => (p.enabled ? 0 : 1) },
  { value: "parameter", label: source === "Mastercard" ? "MC Parameter" : "VW Parameter", read: (p) => p.code },
  { value: "indicator", label: "Parameter Indicator", read: (p) => p.indicator },
  { value: "threshold", label: "Parameter Threshold", read: (p) => p.threshold?.value ?? "" },
  { value: "settings", label: "Parameter Setting", read: (p) => p.settings },
  { value: "reAlert", label: "Re-Alert Increment", read: (p) => p.reAlert },
]

/** The assignment's filters, straight in their card, sorted from the headings. */
export function FiltersTable({ filters }: { filters: DqAssignment["filters"] }) {
  const { sorted, head, sortControl } = useHeadingSort(filters, FILTER_SORT)
  return (
    <>
    <HeaderSort>{sortControl}</HeaderSort>
    <Table>
      <TableHeader>
        <TableRow>
          {head("filter", "w-[240px]")}
          {head("rule", "w-[200px]")}
          {head("value")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((f) => (
          <TableRow key={f.filter}>
            <TableCell>{f.filter}</TableCell>
            <TableCell>{f.rule}</TableCell>
            <TableCell>
              <Two main={f.value} sub={f.note} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </>
  )
}

/** The assignment's parameters, straight in their card, sorted from the headings. */
export function ParametersTable({ parameters, source }: { parameters: DqAssignment["parameters"]; source: QueueSource }) {
  const fields = React.useMemo(() => parameterSort(source), [source])
  const { sorted, head, sortControl } = useHeadingSort(parameters, fields)
  return (
    <>
    <HeaderSort>{sortControl}</HeaderSort>
    <Table>
      <TableHeader>
        <TableRow>
          {head("enabled", "w-[110px]")}
          {head("parameter", "w-[220px]")}
          {head("indicator", "w-[220px]")}
          {head("threshold", "w-[204px]")}
          {head("settings", "w-[180px]")}
          {head("reAlert")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((p) => (
          <TableRow key={p.code}>
            <TableCell>
              {p.enabled ? <Badge className={greenBadge}>Yes</Badge> : <Badge variant="outline">No</Badge>}
            </TableCell>
            <TableCell>
              <Two
                main={
                  <span className="inline-flex items-center gap-1.5">
                    {p.code}
                    <ParameterHelp code={p.code} />
                  </span>
                }
                sub={parameterName(p.code)}
              />
            </TableCell>
            <TableCell>
              <Two main={p.indicator} sub={p.indicatorNote} />
            </TableCell>
            <TableCell>{p.threshold ? <Two main={p.threshold.value} sub={p.threshold.note} /> : "Not used"}</TableCell>
            <TableCell>
              <Two main={p.settings} sub={p.settingsNote} />
            </TableCell>
            <TableCell>
              <Two main={p.reAlert} sub={p.reAlertNote} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </>
  )
}

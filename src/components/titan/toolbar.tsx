"use client"

import * as React from "react"
import { format, parse } from "date-fns"
import { Check, ChevronDown, Plus } from "lucide-react"

import { Button } from "aperia-ds5"
import { DatePicker, Label } from "aperia-ds5"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "aperia-ds5"
import type { ViewScope } from "@/lib/columns"
import { useTitan } from "@/lib/store"
import { ViewSheet } from "./view-sheet"

/** The report date every Titan page reads; a control that sets the page's scope, on its own row under the page header. */
export function ReportDatePicker() {
  const { reportDate, setReportDate } = useTitan()
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="report-date">Report Date</Label>
      <DatePicker
        id="report-date"
        value={format(reportDate, "yyyy-MM-dd")}
        onChange={(day) => {
          if (day) setReportDate(parse(day, "yyyy-MM-dd", new Date()))
        }}
      />
    </div>
  )
}

export function ViewToolbar({ scope }: { scope: ViewScope }) {
  const { viewState, setActiveView } = useTitan()
  const state = viewState[scope]
  const active = state.views.find((v) => v.id === state.activeId)
  const [sheet, setSheet] = React.useState<"edit" | "create" | null>(null)
  const [sheetMode, setSheetMode] = React.useState<"edit" | "create">("edit")

  const openSheet = (mode: "edit" | "create") => {
    setSheetMode(mode)
    setSheet(mode)
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <ReportDatePicker />
      <div className="flex items-center gap-2">
        <Label htmlFor={`view-${scope}`}>View</Label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button id={`view-${scope}`} variant="outline" className="w-[150px] justify-between font-normal">
              <span className="truncate">{active?.name ?? "Select view"}</span>
              <ChevronDown className="opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">Views</DropdownMenuLabel>
            {state.views.map((v) => (
              <DropdownMenuItem key={v.id} onSelect={() => setActiveView(scope, v.id)} className="justify-between">
                {v.name}
                {v.id === state.activeId && <Check />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => openSheet("create")}>
              <Plus /> Create View
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="link" className="text-link" onClick={() => openSheet("edit")} disabled={!active}>
          Edit View
        </Button>
      </div>
      <ViewSheet scope={scope} mode={sheetMode} open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)} />
    </div>
  )
}

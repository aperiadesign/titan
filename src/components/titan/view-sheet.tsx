"use client"

import * as React from "react"
import { toast } from "aperia-ds5"
import { GripVertical, Lock, Search } from "lucide-react"

import { Button } from "aperia-ds5"
import { Checkbox } from "aperia-ds5"
import { Input } from "aperia-ds5"
import { InputGroup, InputGroupAddon, InputGroupInput } from "aperia-ds5"
import { Field, FieldGroup, FieldLabel, ReasonTooltip, Sheet, SheetContent, SheetForm, SheetHeader, SheetTitle, SortableList, SortableRow, moveItem, useSheetForm } from "aperia-ds5"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "aperia-ds5"
import { cn } from "@/lib/utils"
import {
  columnById,
  columnsForScope,
  lockedColumns,
  defaultColumnSettings,
  type ColumnId,
  type ColumnSetting,
  type SavedView,
  type ViewScope,
} from "@/lib/columns"
import { useTitan } from "@/lib/store"

type Draft = { name: string; isDefault: boolean; columns: ColumnSetting[] }

/** A column's checkbox, name and source code, as each row of the Columns list shows them. */
function ColumnToggle({ setting, onToggle }: { setting: ColumnSetting; onToggle: (id: string, visible: boolean) => void }) {
  const def = columnById(setting.id)
  return (
    // A Field row, so the box and its name are one target, 36 tall on a touch screen (aperia-ds5 control-in-field).
    <Field orientation="horizontal" className="flex-1">
      <Checkbox id={`col-${setting.id}`} checked={setting.visible} onCheckedChange={(v) => onToggle(setting.id, v === true)} />
      <FieldLabel htmlFor={`col-${setting.id}`} className="flex-1 font-normal">
        {def.label}
      </FieldLabel>
      {def.code && <span className="text-muted-foreground text-xs">{def.code}</span>}
    </Field>
  )
}

export function ViewSheet({
  scope,
  mode,
  open,
  onOpenChange,
}: {
  scope: ViewScope
  mode: "edit" | "create"
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { viewState, saveView, deleteView } = useTitan()
  const state = viewState[scope]
  const active = state.views.find((v) => v.id === state.activeId)

  const form = useSheetForm<Draft>({ name: "", isDefault: false, columns: [] })
  const { name, isDefault, columns } = form.draft
  const setColumns = (update: (cols: ColumnSetting[]) => ColumnSetting[]) => form.set("columns", update(form.draft.columns))
  const [query, setQuery] = React.useState("")

  // Opening the sheet starts the form from the active view (Edit) or the defaults (Create).
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && mode === "edit" && active) {
      form.reset({ name: active.name, isDefault: state.defaultId === active.id, columns: active.columns })
    } else if (open) {
      form.reset({ name: "", isDefault: false, columns: defaultColumnSettings(scope) })
    }
    if (open) setQuery("")
  }

  const locked = lockedColumns(scope)
  const total = columnsForScope(scope).length
  const shown = locked.length + columns.filter((c) => c.visible).length
  const q = query.trim().toLowerCase()
  const matches = (label: string) => !q || label.toLowerCase().includes(q)

  const toggle = (id: string, visible: boolean) => setColumns((cols) => cols.map((c) => (c.id === id ? { ...c, visible } : c)))

  const submit = () => {
    const view: SavedView = {
      id: mode === "edit" && active ? active.id : `view-${Date.now()}`,
      name: name.trim() || "Untitled view",
      columns,
    }
    saveView(scope, view, isDefault)
    toast.success(mode === "edit" ? "View updated." : "View created.")
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{mode === "edit" ? "Edit View" : "Create View"}</SheetTitle>
        </SheetHeader>
      <SheetForm
        form={form}
        onSubmit={submit}
        pending={false}
        submit={mode === "edit" ? "Save Changes" : "Create View"}
        start={
          mode === "edit" && active ? (
            <AlertDialog>
              <ReasonTooltip reason={state.views.length <= 1 ? "The only view cannot be deleted." : undefined}>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive" disabled={state.views.length <= 1}>
                    Delete View
                  </Button>
                </AlertDialogTrigger>
              </ReasonTooltip>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirm Delete View</AlertDialogTitle>
                  <AlertDialogDescription>This permanently deletes {active.name}.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => {
                      deleteView(scope, active.id)
                      toast.success("View deleted.")
                      onOpenChange(false)
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : undefined
        }
      >
        {/* The library's field group spaces the form's parts, as every form in a sheet does. */}
        <FieldGroup>
        <Field>
          <FieldLabel htmlFor="view-name">View Name</FieldLabel>
          <Input id="view-name" value={name} onChange={(e) => form.set("name", e.target.value)} />
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="view-default" checked={isDefault} onCheckedChange={(v) => form.set("isDefault", v === true)} />
          <FieldLabel htmlFor="view-default" className="font-normal">
            Set as Default View
          </FieldLabel>
        </Field>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Columns</span>
            <Button
              type="button"
              variant="link"
              onClick={() => form.set("columns", defaultColumnSettings(scope))}
            >
              Reset to Default
            </Button>
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput placeholder="Search columns" value={query} onChange={(e) => setQuery(e.target.value)} />
          </InputGroup>
          <p className="text-muted-foreground text-xs">
            {shown} of {total} shown
          </p>

          {/* Every row one list row tall (32 with a mouse, 36 on touch), locked and movable alike, as the filter's choice
              rows and menu rows are. */}
          <ul className="flex flex-col pt-2 pb-4">
            {locked.filter((c) => matches(c.label)).map((c) => (
              <li key={c.id} className="flex min-h-(--list-row) items-center gap-2 text-sm">
                <Lock className="size-4 shrink-0" aria-label="Locked column" />
                {/* Disabled With a Reason: the locked row says why its box cannot be cleared, anywhere on the row. */}
                <ReasonTooltip reason="Always shown.">
                  <Field orientation="horizontal" className="flex-1">
                    <Checkbox id={`col-${c.id}`} checked disabled />
                    <FieldLabel htmlFor={`col-${c.id}`} className="flex-1 font-normal">
                      {c.label}
                    </FieldLabel>
                  </Field>
                </ReasonTooltip>
              </li>
            ))}
            {q ? (
              // While a search narrows the list, rows keep their place and cannot be reordered.
              columns
                .filter((c) => matches(columnById(c.id).label))
                .map((c) => (
                  <li key={c.id} className="flex min-h-(--list-row) items-center gap-2 rounded-sm text-sm">
                    <GripVertical className="size-4 shrink-0 opacity-30" aria-hidden />
                    <ColumnToggle setting={c} onToggle={toggle} />
                  </li>
                ))
            ) : (
              <SortableList
                ids={columns.map((c) => c.id)}
                name={(id) => columnById(id as ColumnId).label}
                onMove={(from, to) => setColumns((cols) => moveItem(cols, from, to))}
              >
                {columns.map((c) => (
                  <SortableRow key={c.id} id={c.id}>
                    {(row, handle) => (
                      <li {...row} className={cn("flex min-h-(--list-row) items-center gap-2 rounded-sm text-sm", row.className)}>
                        {/* The library's grip, pulled in to the 16px icon's place and kept in the text color, as Titan's list shows it. */}
                        <span className="-mx-1.5 flex shrink-0 [&_button]:text-foreground">{handle(`Reorder ${columnById(c.id).label}`)}</span>
                        <ColumnToggle setting={c} onToggle={toggle} />
                      </li>
                    )}
                  </SortableRow>
                ))}
              </SortableList>
            )}
          </ul>
        </div>
        </FieldGroup>
      </SheetForm>
      </SheetContent>
    </Sheet>
  )
}

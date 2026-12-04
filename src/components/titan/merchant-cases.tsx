"use client"

import * as React from "react"
import { FolderOpen } from "lucide-react"

import { Avatar, AvatarFallback, Badge, Button, toast, type FormSchema } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { cn } from "@/lib/utils"
import { SheetForm, useSheet, useSheetForm } from "aperia-ds5"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "aperia-ds5"
import { Input, DatePicker, InputGroupAddon } from "aperia-ds5"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "aperia-ds5"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  matches,
  useComboboxAnchor,
} from "aperia-ds5"
import type { FilterField } from "aperia-ds5/list"
import {
  DataTableContent,
  DataTablePagination,
  DataTableToolbar,
  RecordLink,
  dataTableSortFields,
  isDataTableEmpty,
  useDataTable,
  type ColumnDef,
  type DataTableFeatures,
} from "aperia-ds5/data-table"
import { formatDate, initials } from "aperia-ds5/format"
import { PersonName } from "./person"
import { CASE_BADGE } from "./badges"
import { OpenInVisionWeb, actionsColumn } from "./links"
import { RichTextEditor, RichTextView, recordRichTextUsage } from "./rich-text"
import { PaneSheet, useReportDirty } from "./pane-window"
import { CaseRecordSheet } from "./case-sheet"
import { avatarColors } from "@/lib/avatar-colors"
import { CURRENT_USER } from "@/lib/data"
import { useTitan } from "@/lib/store"
import {
  CASE_ACTIONS,
  CASE_GROUPS,
  CASE_ISSUES,
  CASE_OUTCOMES,
  CASE_OWNERSHIP_GROUPS,
  CASE_PEOPLE,
  CASE_PRIORITIES,
  CASE_STATUSES,
  COMMENT_MAX,
  canEditCase,
  caseIssues,
  draftOf,
  isRequired,
  newCaseDraft,
  statusLabel,
  type CaseDraft,
  type CaseStatus,
  type RiskCase,
} from "@/lib/cases"
import { isBlank } from "@/lib/rich-text"

/**
 * A case's status: its group as a badge, the same everywhere. A status inside the group, such as "Waiting on Merchant",
 * shows in the badge's tooltip as VisionWeb's whole status ("Open · Waiting on Merchant"). The badge takes focus then, so
 * the keyboard reaches it and a screen reader hears it as the badge's description.
 */
export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  return (
    // A row of its own that the badge sits at the start of: a Field stretches its children to its width, and a badge
    // hugs its word.
    <span className="flex">
      {status.status ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge className={cn(CASE_BADGE[status.group], "cursor-default")} tabIndex={0}>
              {status.group}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {status.group} · {status.status}
          </TooltipContent>
        </Tooltip>
      ) : (
        <Badge className={CASE_BADGE[status.group]}>{status.group}</Badge>
      )}
    </span>
  )
}

export const NONE = <span className="text-muted-foreground">—</span>

/** A YYYY-MM-DD day as a Date, for Follow-up's day filter and sort. */
const dayDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** The case list's columns. The title opens the case in its sheet, as a record's name opens the record. */
function caseColumns(open: (c: RiskCase) => void): ColumnDef<DataTableFeatures, RiskCase>[] {
  return [
    { id: "id", accessorFn: (c) => c.id, header: "Case ID", cell: ({ row }) => <span className="tabular-nums">{row.original.id}</span> },
    {
      id: "title",
      accessorFn: (c) => c.title,
      header: "Title",
      // Up to 320px, so most titles show whole; a longer one ends in "…" and shows in full in the case's sheet. The table
      // scrolls sideways under its pinned action when the columns run past the card.
      cell: ({ row }) => (
        <RecordLink className="max-w-80" title={row.original.title} onClick={() => open(row.original)}>
          {row.original.title}
        </RecordLink>
      ),
    },
    {
      id: "status",
      accessorFn: (c) => c.status.group,
      header: "Status",
      enableGlobalFilter: false,
      cell: ({ row }) => <CaseStatusBadge status={row.original.status} />,
    },
    {
      id: "priority",
      accessorFn: (c) => c.priority,
      header: "Priority",
      enableGlobalFilter: false,
      // By rank, Critical first, not by name.
      sortFn: (x, y) => CASE_PRIORITIES.indexOf(x.original.priority as never) - CASE_PRIORITIES.indexOf(y.original.priority as never),
    },
    {
      id: "assignee",
      accessorFn: (c) => c.assignee,
      header: "Assigned To",
      enableGlobalFilter: false,
      cell: ({ row }) => <PersonName name={row.original.assignee || undefined} />,
    },
    {
      id: "followUp",
      accessorFn: (c) => (c.followUp ? dayDate(c.followUp) : null),
      header: "Follow-up",
      enableGlobalFilter: false,
      cell: ({ row }) => <span className="tabular-nums">{row.original.followUp ? formatDate(row.original.followUp) : NONE}</span>,
    },
    // Every case is worked in VisionWeb, so every row opens it there, as a VisionWeb alert's row does in Alerts.
    actionsColumn<RiskCase>((c) => <OpenInVisionWeb name={`Case ${c.id}`} />),
  ]
}

/**
 * The merchant's risk cases, as a list with the toolbar every list has: search, filters, Sort, and Add Case, the list's
 * primary action, at its end. Users add a case here and edit the ones they added; the case is worked in VisionWeb, where
 * its status changes, so each case opens there from its sheet. A tab's body, under the merchant page's card tabs: no card
 * of its own.
 */
export function MerchantCases({ mid }: { mid: string }) {
  const { cases } = useTitan()
  const list = React.useMemo(() => cases[mid] ?? [], [cases, mid])
  const sheet = useSheet<RiskCase | null>(null)
  const { show } = sheet
  // A case's title opens it in the sheet Add Case opens in. (The case pane beside the page is off while this is tried.)
  const columns = React.useMemo(() => caseColumns((c) => show(c)), [show])
  const table = useDataTable({ columns, data: list })
  const sortFields = dataTableSortFields(table)
  const fields = React.useMemo<FilterField<RiskCase>[]>(
    () => [
      { id: "status", label: "Status", type: "enum", options: CASE_GROUPS.map((g) => ({ value: g, text: g })), read: (c) => c.status.group },
      { id: "priority", label: "Priority", type: "enum", options: CASE_PRIORITIES.map((p) => ({ value: p, text: p })), read: (c) => c.priority },
      { id: "assignee", label: "Assigned To", type: "enum", options: CASE_PEOPLE.map((p) => ({ value: p.name, text: p.name })), read: (c) => c.assignee },
      { id: "followUp", label: "Follow-up", type: "day", read: (c) => (c.followUp ? dayDate(c.followUp) : null) },
    ],
    []
  )
  const add = <Button onClick={() => show(null)}>Add Case</Button>

  return (
    <div className="flex flex-col">
      {!isDataTableEmpty(table) && (
        <DataTableToolbar
          table={table}
          search={{ placeholder: "Search case ID or title" }}
          filters={{ fields }}
          sort={sortFields}
          actions={add}
          className="px-4 pt-4 pb-4"
        />
      )}
      {/* With no cases, the toolbar is gone and Add Case sits in the empty state, so it shows in one place. */}
      <DataTableContent
        table={table}
        sort={sortFields}
        card={false}
        empty={{ title: "No Cases", icon: <FolderOpen />, actions: add }}
        footer={<DataTablePagination table={table} />}
      />
      <CaseRecordSheet mid={mid} sheet={sheet} />
    </div>
  )
}

/** The case's sheet: Add Case for a new one, Edit Case for its opener, and read only for everyone else. */
export function CaseSheet({ mid, sheet }: { mid: string; sheet: ReturnType<typeof useSheet<RiskCase | null>> }) {
  const c = sheet.record
  const editable = !c || canEditCase(c, CURRENT_USER.name)
  return (
    // In the pane it opens from, not over the window: the pane-as-window pilot (pane-window.tsx).
    <PaneSheet
      open={sheet.open}
      onOpenChange={sheet.onOpenChange}
      // The case's ID and who opened it are in its pane, beside the sheet: the sheet names only what it does.
      title={!c ? "Add Case" : editable ? "Edit Case" : "Case Details"}
    >
      <CaseForm key={sheet.key} mid={mid} record={c} readOnly={!editable} onDone={() => sheet.onOpenChange(false)} />
    </PaneSheet>
  )
}

const caseSchema: FormSchema<CaseDraft> = {
  safeParse(input) {
    const issues = caseIssues(input as CaseDraft)
    return issues.length ? { success: false, error: { issues } } : { success: true, data: input as CaseDraft }
  },
}

/** A field's label, with "(Optional)" when VisionWeb does not require it. */
const label = (text: string, field: keyof CaseDraft) => (isRequired(field) ? text : `${text} (Optional)`)

export function CaseForm({
  mid,
  record,
  readOnly,
  onDone,
}: {
  mid: string
  record: RiskCase | null
  readOnly: boolean
  onDone: () => void
}) {
  const { openCase, updateCase } = useTitan()
  const form = useSheetForm<CaseDraft>(() => (record ? draftOf(record) : newCaseDraft(CURRENT_USER.name)))
  const { draft, set, errors } = form
  // Unsaved Changes asks before the pane's sheet closes, once something was typed.
  useReportDirty(!readOnly && form.dirty)
  // The comment's length in the words users see, from the editor: its HTML is longer.
  const [commentLength, setCommentLength] = React.useState(0)

  function submit() {
    const parsed = form.check(caseSchema, draft)
    if (!parsed) return
    if (!isBlank(parsed.comment)) recordRichTextUsage(parsed.comment)
    if (record) {
      updateCase(mid, record.id, parsed)
      toast("Case updated.")
    } else {
      openCase(mid, parsed)
      toast("Case added.")
    }
    onDone()
  }

  return (
    <SheetForm
      form={form}
      onSubmit={submit}
      pending={false}
      submit={record ? "Save Changes" : "Add Case"}
      readOnly={readOnly}
    >
      {/* The case's details; for a new case, its first comment under them, each section under its title with a full-width
          line between (FormSection). Editing has the details alone, so they take no title. Only what Titan can change is
          here; a new case starts Open, so Status shows only when editing. */}
      <FieldGroup>
        <FormSection title={record ? undefined : "Details"}>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor="case-title">{label("Title", "title")}</FieldLabel>
              <Input
                id="case-title"
                autoFocus={!record}
                disabled={readOnly}
                placeholder="e.g. Keyed volume spike"
                value={draft.title}
                aria-invalid={Boolean(errors.title)}
                onChange={(e) => set("title", e.target.value)}
              />
              <FieldError>{errors.title}</FieldError>
            </Field>
            {/* Editing a case changes its status too; a new case starts Open. */}
            {record && draft.status && (
              <div className="grid gap-6 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="case-status">Status</FieldLabel>
                  <CaseStatusSelect id="case-status" value={draft.status} onChange={(v) => set("status", v)} disabled={readOnly} />
                </Field>
              </div>
            )}
            <div className="grid gap-6 sm:grid-cols-2">
              <PickField
                id="case-priority"
                label={label("Priority", "priority")}
                prompt="Pick a priority"
                options={CASE_PRIORITIES}
                value={draft.priority}
                onChange={(v) => set("priority", v)}
                error={errors.priority}
                disabled={readOnly}
              />
              <PickField
                id="case-group"
                label={label("Ownership Group", "ownershipGroup")}
                prompt="Pick an ownership group"
                options={CASE_OWNERSHIP_GROUPS}
                value={draft.ownershipGroup}
                onChange={(v) => set("ownershipGroup", v)}
                error={errors.ownershipGroup}
                disabled={readOnly}
              />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="case-assignee">{label("Assigned To", "assignee")}</FieldLabel>
                <PersonPicker id="case-assignee" value={draft.assignee} onChange={(v) => set("assignee", v)} disabled={readOnly} />
              </Field>
              <Field>
                <FieldLabel htmlFor="case-follow-up">{label("Follow-up", "followUp")}</FieldLabel>
                <DatePicker
                  id="case-follow-up"
                  value={draft.followUp}
                  onChange={(v) => set("followUp", v as string)}
                  disabled={readOnly}
                />
              </Field>
            </div>
            <ChipsField
              id="case-issues"
              label={label("Issues", "issues")}
              prompt="Pick issues"
              options={CASE_ISSUES}
              value={draft.issues}
              onChange={(v) => set("issues", v)}
              error={errors.issues}
              disabled={readOnly}
            />
            <ChipsField
              id="case-actions"
              label={label("Actions", "actions")}
              prompt="Pick actions"
              options={CASE_ACTIONS}
              value={draft.actions}
              onChange={(v) => set("actions", v)}
              error={errors.actions}
              disabled={readOnly}
            />
            {/* Half width, as the other short lists. Until aperia-ds5 0.4.3, a wide Select list animates its width as it opens. */}
            <div className="grid gap-6 sm:grid-cols-2">
              <PickField
                id="case-outcome"
                label={label("Outcome", "outcome")}
                prompt="Pick an outcome"
                options={CASE_OUTCOMES}
                value={draft.outcome}
                onChange={(v) => set("outcome", v)}
                disabled={readOnly}
              />
            </div>
        </FormSection>
        {/* A new case's first comment. Later comments are added in the case's pane, as notes are in their card. */}
        {!record && (
          <FormSection title="Comments">
            <Field>
              <FieldLabel id="case-comment-label" htmlFor="case-comment">
                {label("Comment", "comment")}
              </FieldLabel>
              <RichTextEditor
                id="case-comment"
                labelId="case-comment-label"
                placeholder="e.g. Asked the merchant why keyed sales rose."
                maxLength={COMMENT_MAX}
                value={draft.comment}
                onChange={(html, length) => {
                  set("comment", html)
                  setCommentLength(length)
                }}
              />
              <CommentCount length={commentLength} />
            </Field>
          </FormSection>
        )}
      </FieldGroup>
    </SheetForm>
  )
}

/** A section of the case's sheet under its title, as Forms in Sheets builds one. With no title, the sheet's only
 * section: its fields alone, as the sheet's title already names them. */
function FormSection({ title, children }: { title?: string; children: React.ReactNode }) {
  if (!title) return <FieldGroup>{children}</FieldGroup>
  return (
    // Full width for now: out through SheetForm's 16px padding (-mx-4) and back in (px-4), so the line between sections
    // runs edge to edge. Owner's choice until aperia-ds5 ships its section part for sheets (0.4.3 candidate); then use it.
    <div className="-mx-4 border-t px-4 pt-5 first:border-t-0 first:pt-0">
      <FieldSet>
        <FieldLegend variant="legend" className="mb-4 font-semibold">
          {title}
        </FieldLegend>
        <FieldGroup>{children}</FieldGroup>
      </FieldSet>
    </div>
  )
}

/** A case's comments, newest first, as the merchant's Notes list theirs, for a card to hold. They never change; a new
 * comment adds to them, as in VisionWeb. */
export function CaseCommentList({ comments }: { comments: RiskCase["comments"] }) {
  return (
    <ItemGroup>
      {[...comments].reverse().map((m, i) => (
        <React.Fragment key={m.id}>
          {i > 0 && <ItemSeparator />}
          <Item className="flex-wrap gap-y-2">
            <ItemMedia className="self-center">
              <Avatar size="lg" colors={avatarColors(m.author)} label={m.author}>
                <AvatarFallback>{initials(m.author)}</AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{m.author}</ItemTitle>
              <ItemDescription>{m.dateTime}</ItemDescription>
            </ItemContent>
            <RichTextView html={m.body} className="basis-full" />
          </Item>
        </React.Fragment>
      ))}
    </ItemGroup>
  )
}

/** A case's status, from VisionWeb's Statuses list: each group, then the statuses inside it, named as VisionWeb names them. */
export function CaseStatusSelect({
  id,
  value,
  onChange,
  disabled,
  className,
}: {
  id: string
  value: CaseStatus
  onChange: (value: CaseStatus) => void
  disabled?: boolean
  className?: string
}) {
  return (
    <Select
      value={statusLabel(value)}
      onValueChange={(v) => onChange(CASE_STATUSES.find((s) => statusLabel(s) === v) ?? value)}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={cn("w-full", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CASE_STATUSES.map((s) => (
          <SelectItem key={statusLabel(s)} value={statusLabel(s)}>
            {statusLabel(s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** One pick from a short list of VisionWeb's values: a Select, as each list has 10 options or fewer. */
function PickField({
  id,
  label,
  prompt,
  options,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string
  label: string
  prompt: string
  options: readonly string[]
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full" aria-invalid={Boolean(error)}>
          <SelectValue placeholder={prompt} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError>{error}</FieldError>
    </Field>
  )
}

/** Several picks from one of VisionWeb's lists, each a chip. */
function ChipsField({
  id,
  label,
  prompt,
  options,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string
  label: string
  prompt: string
  options: readonly string[]
  value: string[]
  onChange: (value: string[]) => void
  error?: string
  disabled?: boolean
}) {
  const anchor = useComboboxAnchor()
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox
        multiple
        items={[...options]}
        value={value}
        onValueChange={(next: string[]) => onChange(next)}
        filter={(o: string, query) => matches(o, query.trim())}
        disabled={disabled}
        autoHighlight
      >
        <ComboboxChips ref={anchor} className="w-full">
          <ComboboxValue>
            {(chips: string[]) => (
              <React.Fragment>
                {chips.map((o) => (
                  <ComboboxChip key={o} showRemove={!disabled}>
                    {o}
                  </ComboboxChip>
                ))}
                {/* The field turns red from its input's aria-invalid. */}
                <ComboboxChipsInput
                  id={id}
                  aria-invalid={Boolean(error)}
                  placeholder={chips.length === 0 ? prompt : undefined}
                />
              </React.Fragment>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
          <ComboboxList>
            {(o: string) => (
              <ComboboxItem key={o} value={o}>
                {o}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldError>{error}</FieldError>
    </Field>
  )
}

type Person = (typeof CASE_PEOPLE)[number]

/** Who works the case in VisionWeb: a person, with their picture and team, so similar names stay apart. */
function PersonPicker({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string
  value: string
  onChange: (name: string) => void
  disabled?: boolean
}) {
  const anchor = useComboboxAnchor()
  const picked = CASE_PEOPLE.find((p) => p.name === value) ?? null
  return (
    <Combobox
      items={[...CASE_PEOPLE]}
      value={picked}
      onValueChange={(p: Person | null) => onChange(p?.name ?? "")}
      itemToStringLabel={(p: Person) => p.name}
      filter={(p: Person, query) => matches(p.name, query.trim())}
      disabled={disabled}
      autoHighlight
    >
      <div ref={anchor} className="w-full">
        <ComboboxInput id={id} placeholder="Pick a person" className="w-full" showClear>
          {picked && (
            <InputGroupAddon align="inline-start">
              <Avatar size="xs" colors={avatarColors(picked.name)}>
                <AvatarFallback>{initials(picked.name)}</AvatarFallback>
              </Avatar>
            </InputGroupAddon>
          )}
        </ComboboxInput>
      </div>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
        <ComboboxList>
          {(p: Person) => (
            <ComboboxItem key={p.name} value={p}>
              <Avatar size="xs" colors={avatarColors(p.name)}>
                <AvatarFallback>{initials(p.name)}</AvatarFallback>
              </Avatar>
              <span className="truncate">{p.name}</span>
              <span className="truncate text-muted-foreground">{p.team}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/** A comment's length against VisionWeb's limit, once it is near: from 90%. */
export function CommentCount({ length }: { length: number }) {
  if (length < COMMENT_MAX * 0.9) return null
  return (
    <FieldDescription className="text-right tabular-nums">
      {length.toLocaleString("en-US")} / {COMMENT_MAX.toLocaleString("en-US")}
    </FieldDescription>
  )
}

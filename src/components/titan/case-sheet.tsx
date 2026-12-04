"use client"

import * as React from "react"
import { Columns2, ExternalLink } from "lucide-react"

import { Button, PageProperty, SheetFooter, type useSheet } from "aperia-ds5"
import { ReasonAction } from "@/components/recipes/reason-action"
import { CaseActivityLogCard, CaseCommentsCard, CaseDetailsCard, useCaseProperties } from "./case-pane"
import { CaseForm } from "./merchant-cases"
import { PaneSheet } from "./pane-window"
import { canEditCase, type RiskCase } from "@/lib/cases"
import { CURRENT_USER } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { useCasePane } from "./case-pane-address"

/**
 * A merchant's case in a sheet, the one Add Case opens in: a new case's form, or a quick look at a case to read, comment
 * on and, for its opener, edit, with Open in Split View for more room. Edit Case turns the same sheet into the case's form; saving or cancelling it comes back to the case.
 */
export function CaseRecordSheet({ mid, sheet }: { mid: string; sheet: ReturnType<typeof useSheet<RiskCase | null>> }) {
  const { cases } = useTitan()
  // The case as it is now, so a comment added in the sheet shows at once; the record the sheet opened with while it
  // slides out.
  const c = sheet.record ? ((cases[mid] ?? []).find((x) => x.id === sheet.record!.id) ?? sheet.record) : null
  // The opening whose case is in its form, so each opening starts on the case, not its form.
  const [editingKey, setEditingKey] = React.useState<string | null>(null)
  const editing = editingKey === sheet.key
  const setEditing = (on: boolean) => setEditingKey(on ? sheet.key : null)
  const editable = !c || canEditCase(c, CURRENT_USER.name)
  const form = !c || editing
  const casePane = useCasePane(mid)

  return (
    <PaneSheet
      open={sheet.open}
      // Closing the case's form goes back to the case; closing the case closes the sheet.
      onOpenChange={(next) => (!next && c && editing ? setEditing(false) : sheet.onOpenChange(next))}
      title={!c ? "Add Case" : editing ? "Edit Case" : c.title}
      // A quick look stays in the sheet; for more room, the case moves to the split view beside the merchant, where Back
      // closes it and its address can be shared.
      actions={
        c &&
        !editing && (
          // Only where two panes fit: on a phone the sheet already fills the screen, as a pane would.
          <Button
            variant="ghost"
            size="sm"
            className="hidden md:inline-flex"
            onClick={() => {
              sheet.onOpenChange(false)
              casePane.open(c.id)
            }}
          >
            <Columns2 /> Open in Split View
          </Button>
        )
      }
    >
      {form ? (
        <CaseForm
          key={`${sheet.key}-${editing}`}
          mid={mid}
          record={c}
          readOnly={!editable}
          onDone={() => (c ? setEditing(false) : sheet.onOpenChange(false))}
        />
      ) : (
        <CaseRead mid={mid} c={c} editable={editable} onEdit={() => setEditing(true)} />
      )}
    </PaneSheet>
  )
}

/**
 * The case to read, mirroring its page: the page header's facts, label over value, then the same cards (Card: a group
 * keeps its card wherever it shows) in the page's one column: its Details, its Comments, then its Activity Log. Edit
 * Case and Open in VisionWeb in the footer.
 */
function CaseRead({ mid, c, editable, onEdit }: { mid: string; c: RiskCase; editable: boolean; onEdit: () => void }) {
  const properties = useCaseProperties(mid, c)
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {/* The sheet's header holds only the title, so the facts lead its body, label over value as in PageHeader. The sheet
            is narrower than a page, where a wrapping row left one fact alone on its line: two even columns on a phone,
            three from sm, so the facts line up in columns. */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
          {properties.map(([label, value]) => (
            <PageProperty key={label} label={label}>
              {value}
            </PageProperty>
          ))}
        </dl>
        <CaseDetailsCard c={c} />
        <CaseCommentsCard mid={mid} c={c} canComment={editable} />
        <CaseActivityLogCard mid={mid} c={c} />
      </div>
      <SheetFooter>
        {/* Shown to everyone, so the case's actions stay in one place; the tooltip says why for anyone but its opener. */}
        <ReasonAction reason={editable ? undefined : `Only ${c.createdBy} can edit this case.`}>
          <Button variant="outline" onClick={onEdit} disabled={!editable}>
            Edit Case
          </Button>
        </ReasonAction>
        {/* The case is worked in VisionWeb (a demo link, as elsewhere). */}
        <Button asChild>
          <a href="#" onClick={(e) => e.preventDefault()}>
            Open in VisionWeb <ExternalLink />
          </a>
        </Button>
      </SheetFooter>
    </>
  )
}

"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLink } from "lucide-react"

import { Button, PageProperty, ReasonTooltip, SheetFooter, type useSheet } from "aperia-ds5"
import { CaseActivityLogCard, CaseCommentsCard, CaseDetailsCard, useCaseProperties } from "./case-page"
import { CaseForm } from "./merchant-cases"
import { PaneSheet } from "./pane-window"
import { canEditCase, type RiskCase } from "@/lib/cases"
import { DeleteCaseButton } from "./case-delete"
import { openVisionWeb } from "./links"
import { CURRENT_USER } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { caseHref, queueOfPath } from "@/lib/routes"

/**
 * A merchant's case in a sheet, the one Add Case opens in: a new case's form, or a quick look at a case to read, comment
 * on and, for its opener, edit, with Open Case Page for more room. Edit Case turns the same sheet into the case's form; saving or cancelling it comes back to the case.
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
  // The queue the merchant's page sits under, so the case's own page stays under it too.
  const queueId = queueOfPath(usePathname())

  return (
    <PaneSheet
      open={sheet.open}
      // Closing the case's form goes back to the case; closing the case closes the sheet.
      onOpenChange={(next) => (!next && c && editing ? setEditing(false) : sheet.onOpenChange(next))}
      title={!c ? "Add Case" : editing ? "Edit Case" : c.title}
      // A quick look stays in the sheet; for more room, the case opens on its own page, where Back returns to the
      // merchant and its address can be shared (aperia-ds5 0.5.0-beta.2: records open on their own page).
      actions={
        c &&
        !editing && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={caseHref(mid, c.id, queueId)}>Open Case Page</Link>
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
        <CaseRead mid={mid} c={c} editable={editable} onEdit={() => setEditing(true)} onDeleted={() => sheet.onOpenChange(false)} />
      )}
    </PaneSheet>
  )
}

/**
 * The case to read, mirroring its page: the page header's facts, label over value, then the same cards (Card: a group
 * keeps its card wherever it shows) in the page's one column: its Details, its Comments, then its Activity Log. Edit
 * Case and Open in VisionWeb in the footer.
 */
function CaseRead({ mid, c, editable, onEdit, onDeleted }: { mid: string; c: RiskCase; editable: boolean; onEdit: () => void; onDeleted: () => void }) {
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
        {/* A small record's Delete starts its sheet's footer, apart from its other actions (aperia-ds5 Confirmations
            and Delete); once deleted, the sheet closes on the merchant's page. */}
        <DeleteCaseButton mid={mid} c={c} onDeleted={onDeleted} />
        <span className="flex-1" />
        {/* Shown to everyone, so the case's actions stay in one place; the tooltip says why for anyone but its opener. */}
        <ReasonTooltip reason={editable ? undefined : `Only ${c.createdBy} can edit this case.`}>
          <Button variant="outline" onClick={onEdit} disabled={!editable}>
            Edit Case
          </Button>
        </ReasonTooltip>
        {/* The case is worked in VisionWeb (a demo link, as elsewhere). */}
        <Button asChild>
          <a href="#" onClick={openVisionWeb()}>
            Open in VisionWeb <ExternalLink />
          </a>
        </Button>
      </SheetFooter>
    </>
  )
}

"use client"

import * as React from "react"
import { Columns2, ExternalLink } from "lucide-react"

import { Button, FieldLegend, FieldSet, ItemGroup, ReasonTooltip, SheetFooter, type useSheet } from "aperia-ds5"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "aperia-ds5"
import { formatDate } from "aperia-ds5/format"
import { DetailRow, DetailSection } from "@/components/recipes/detail-section"
import { CaseCommentForm, emptyState, lines } from "./case-pane"
import { CaseCommentList, CaseForm, CaseStatusBadge, NONE } from "./merchant-cases"
import { ActivityItem } from "./merchant-notes"
import { PaneSheet } from "./pane-window"
import { PersonName } from "./person"
import { canEditCase, caseLog, type RiskCase } from "@/lib/cases"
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

/** A section of the case under its title, a full-width line between them, as the Add Case sheet's sections. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="-mx-4 border-t px-4 pt-5 first:border-t-0 first:pt-0">
      <FieldSet>
        <FieldLegend variant="legend" className="mb-4 font-semibold">
          {title}
        </FieldLegend>
        {children}
      </FieldSet>
    </div>
  )
}

/** The case to read: its details, then its comments, newest first, and its Activity Log in a tab each; Edit Case and Open in VisionWeb under them. */
function CaseRead({ mid, c, editable, onEdit }: { mid: string; c: RiskCase; editable: boolean; onEdit: () => void }) {
  const { activity } = useTitan()
  const log = React.useMemo(() => caseLog(c, activity[mid] ?? []), [c, activity, mid])
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-col gap-5 p-4">
          <Section title="Details">
            <DetailSection>
              <DetailRow label="Case ID">
                <span className="tabular-nums">{c.id}</span>
              </DetailRow>
              <DetailRow label="Status">
                <CaseStatusBadge status={c.status} />
              </DetailRow>
              <DetailRow label="Priority">{c.priority}</DetailRow>
              <DetailRow label="Ownership Group">{c.ownershipGroup}</DetailRow>
              <DetailRow label="Assigned To">
                <PersonName name={c.assignee || undefined} />
              </DetailRow>
              <DetailRow label="Follow-up">
                <span className="tabular-nums">{c.followUp ? formatDate(c.followUp) : NONE}</span>
              </DetailRow>
              <DetailRow label="Issues" wide>
                {lines(c.issues)}
              </DetailRow>
              <DetailRow label="Actions" wide>
                {lines(c.actions)}
              </DetailRow>
              <DetailRow label="Outcome">{c.outcome || NONE}</DetailRow>
              <DetailRow label="Opened By">
                <PersonName name={c.createdBy} />
              </DetailRow>
              <DetailRow label="Opened On">
                <span className="tabular-nums">{c.createdAt}</span>
              </DetailRow>
              <DetailRow label="Last Updated">
                <span className="tabular-nums">{c.updatedAt}</span>
              </DetailRow>
            </DetailSection>
          </Section>
          {/* Comments and Activity Log, a tab each, as the merchant's Notes and Activity Log: the tabs head the section. */}
          <div className="-mx-4 border-t px-4 pt-5">
            <Tabs defaultValue="comments" className="gap-4">
              <TabsList>
                <TabsTrigger value="comments">Comments</TabsTrigger>
                <TabsTrigger value="activity">Activity Log</TabsTrigger>
              </TabsList>
              <TabsContent value="comments" className="flex flex-col gap-4">
                {/* Only the case's opener adds to it in Titan, as only they edit it. */}
                {editable && <CaseCommentForm mid={mid} c={c} />}
                {c.comments.length === 0 ? (
                  emptyState("No Comments")
                ) : (
                  // Items carry their own 12px inset: out by it, so pictures line up with the tabs.
                  <div className="-mx-3">
                    <CaseCommentList comments={c.comments} />
                  </div>
                )}
              </TabsContent>
              <TabsContent value="activity">
                <ItemGroup className="-mx-3 gap-4">
                  {log.map((a, i) => (
                    <ActivityItem key={a.id} entry={a} last={i === log.length - 1} />
                  ))}
                </ItemGroup>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      <SheetFooter className="flex-row flex-wrap justify-end sm:flex-nowrap">
        {/* Shown to everyone, so the case's actions stay in one place; the tooltip says why for anyone but its opener. */}
        <ReasonTooltip reason={editable ? undefined : `Only ${c.createdBy} can edit this case.`}>
          <Button variant="outline" onClick={onEdit} disabled={!editable}>
            Edit Case
          </Button>
        </ReasonTooltip>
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

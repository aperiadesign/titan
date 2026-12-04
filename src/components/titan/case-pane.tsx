"use client"

import * as React from "react"
import Link from "next/link"
import { ExternalLink, Inbox, X } from "lucide-react"

import { AppContent, Button, PageHeader, RecordLink, toast, useSheet } from "aperia-ds5"
import { Field, FieldError } from "aperia-ds5"
import { Card, CardContent, CardHeader, CardTitle, ItemGroup } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { formatDate } from "aperia-ds5/format"
import { DetailRow, DetailSection } from "@/components/recipes/detail-section"
import { ReasonAction } from "@/components/recipes/reason-action"
import { CaseCommentList, CaseSheet, CaseStatusBadge, CommentCount, NONE } from "./merchant-cases"
import { ActivityItem } from "./merchant-notes"
import { PaneWindow } from "./pane-window"
import { useCasePane } from "./case-pane-address"
import { merchantHref, queueOfPath } from "@/lib/routes"
import { usePathname } from "next/navigation"
import { RichTextEditor, recordRichTextUsage } from "./rich-text"
import { PersonName } from "./person"
import { COMMENT_MAX, canEditCase, caseLog, type RiskCase } from "@/lib/cases"
import { isBlank } from "@/lib/rich-text"
import { CURRENT_USER, getMerchant } from "@/lib/data"
import { useTitan } from "@/lib/store"

/** A list of VisionWeb values, such as a case's issues, one to a line, or the em dash when it has none. */
export const lines = (values: string[]) =>
  values.length ? <div className="flex flex-col">{values.map((v) => <span key={v}>{v}</span>)}</div> : NONE

/**
 * A case, read in a pane beside its merchant's page, so the merchant's alerts and transactions stay in view (App Shell:
 * a record's details go in a pane beside its list, not in a sheet). Its opener edits it from here, in the case's sheet,
 * as every form opens in a sheet. Titan's first second pane: a trial of aperia-ds5's split view.
 */
export function CasePane({
  mid,
  id,
  className,
  style,
}: {
  mid: string
  id: string
  className?: string
  style?: React.CSSProperties
}) {
  const { close } = useCasePane(mid)
  return (
    <PaneWindow className={className} style={style} aria-label="Case">
      <AppContent>
        <CaseBody mid={mid} id={id} onClose={close} />
      </AppContent>
    </PaneWindow>
  )
}

/** A case on its own page, the only pane: its Merchant property leads back to the merchant. */
export function CasePage({ mid, id }: { mid: string; id: string }) {
  return <CaseBody mid={mid} id={id} />
}

/**
 * A pane's own close, in its PageHeader's menu slot, at the end of the title's line (Titan has no pane header). Shown only while another pane sits
 * beside it: a single pane is the page.
 */
export function PaneClose({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} onClick={onClick}>
          <X />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Close</TooltipContent>
    </Tooltip>
  )
}

/** The case, in a pane or on its page, with the sheet its opener edits it in; or that it is not found. */
function CaseBody({ mid, id, onClose }: { mid: string; id: string; onClose?: () => void }) {
  const { cases } = useTitan()
  const c = (cases[mid] ?? []).find((x) => x.id === id)
  const sheet = useSheet<RiskCase | null>(null)
  if (!c)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Case Not Found</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  return (
    <>
      <CaseView mid={mid} c={c} onEdit={() => sheet.show(c)} onClose={onClose} />
      <CaseSheet mid={mid} sheet={sheet} />
    </>
  )
}

function CaseView({ mid, c, onEdit, onClose }: { mid: string; c: RiskCase; onEdit: () => void; onClose?: () => void }) {
  const editable = canEditCase(c, CURRENT_USER.name)
  const merchant = getMerchant(mid)
  // Back to the merchant at the address the case sits under: under its queue when opened from one.
  const queueId = queueOfPath(usePathname())
  return (
    <>
      {/* The case's facts, its ID and who opened it when included, as properties: label over value, one row of them. */}
      <PageHeader
        title={c.title}
        actions={
          <>
            {/* Shown to everyone, so the case's actions stay in one place; only its opener can use it, and the tooltip
                says why for everyone else. */}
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
          </>
        }
        // In the pane beside the merchant: the pane's own Close, in the menu slot, which stays at the end of the title's
        // line on a phone too.
        menu={onClose && <PaneClose label="Close Case" onClick={onClose} />}
        properties={[
          // The merchant the case is about, first, so a case read on its own page or shared still says whose it is.
          [
            "Merchant",
            merchant ? (
              <RecordLink key="merchant" asChild>
                <Link href={merchantHref(merchant.mid, queueId)}>{merchant.name}</Link>
              </RecordLink>
            ) : (
              <span key="merchant" className="tabular-nums">{mid}</span>
            ),
          ],
          ["Case ID", <span key="id" className="tabular-nums">{c.id}</span>],
          ["Status", <CaseStatusBadge key="status" status={c.status} />],
          ["Priority", c.priority],
          ["Assigned To", <PersonName key="assignee" name={c.assignee || undefined} />],
          ["Follow-up", c.followUp ? formatDate(c.followUp) : NONE],
          ["Opened By", <PersonName key="opener" name={c.createdBy} />],
          ["Opened On", <span key="opened" className="tabular-nums">{c.createdAt}</span>],
        ]}
      />
      {/* The merchant page's split: a main column and a side column (9/3) from the page container's large width (60rem),
          each card at its own height; one column, main first, below it. Comments are the case's main action, so they take
          the main column; its details and Activity Log sit beside them. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 @min-page-lg:grid-cols-12">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-page-lg:col-span-9">
          <CaseCommentsCard mid={mid} c={c} canComment={editable} />
        </div>
        {/* Below the large width the side column dissolves into the page's one column, so its Details can lead it: the case's
            facts first on a phone, then its Comments, then its Activity Log. */}
        <div className="contents @min-page-lg:col-span-3 @min-page-lg:grid @min-page-lg:grid-cols-[minmax(0,1fr)] @min-page-lg:gap-4">
          <CaseDetailsCard c={c} className="order-first @min-page-lg:order-none" />
          <CaseActivityLogCard mid={mid} c={c} />
        </div>
      </div>
    </>
  )
}

/**
 * The case's details, the same card in the pane and in the sheet (Card: a group keeps its card wherever it shows). In the
 * pane, the case's facts (Case ID, Status, who has it) are its page header's properties; the sheet's header holds only
 * the title, so there they lead the card (withFacts).
 */
export function CaseDetailsCard({ c, withFacts = false, className }: { c: RiskCase; withFacts?: boolean; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        {/* The same rows as Merchant Information: side by side with room, the label over its value without. */}
        <DetailSection>
          {withFacts && (
            <>
              <DetailRow label="Case ID">
                <span className="tabular-nums">{c.id}</span>
              </DetailRow>
              <DetailRow label="Status">
                <CaseStatusBadge status={c.status} />
              </DetailRow>
              <DetailRow label="Priority">{c.priority}</DetailRow>
            </>
          )}
          <DetailRow label="Ownership Group" wide>{c.ownershipGroup}</DetailRow>
          {withFacts && (
            <>
              <DetailRow label="Assigned To">
                <PersonName name={c.assignee || undefined} />
              </DetailRow>
              <DetailRow label="Follow-up">
                <span className="tabular-nums">{c.followUp ? formatDate(c.followUp) : NONE}</span>
              </DetailRow>
            </>
          )}
          <DetailRow label="Issues" wide>{lines(c.issues)}</DetailRow>
          <DetailRow label="Actions" wide>{lines(c.actions)}</DetailRow>
          <DetailRow label="Outcome">{c.outcome || NONE}</DetailRow>
          {withFacts && (
            <>
              <DetailRow label="Opened By">
                <PersonName name={c.createdBy} />
              </DetailRow>
              <DetailRow label="Opened On">
                <span className="tabular-nums">{c.createdAt}</span>
              </DetailRow>
            </>
          )}
          <DetailRow label="Last Updated" wide>{c.updatedAt}</DetailRow>
        </DetailSection>
      </CardContent>
    </Card>
  )
}

/** A card's empty state, as the merchant's Notes card has. */
export const emptyState = (title: string) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Inbox />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)

/**
 * The case's comments, its main action: a new one is written at the top and added at once, then every comment, newest
 * first. Comments never change once added, as in VisionWeb. Only the case's opener adds to it in Titan, as only they
 * edit it.
 */
export function CaseCommentsCard({ mid, c, canComment }: { mid: string; c: RiskCase; canComment: boolean }) {
  const comments = c.comments
  return (
    <Card>
      <CardHeader>
        <CardTitle>Comments</CardTitle>
      </CardHeader>
      {(canComment || comments.length === 0) && (
        <CardContent className="flex flex-col gap-4">
          {canComment && <CaseCommentForm mid={mid} c={c} />}
          {comments.length === 0 && emptyState("No Comments")}
        </CardContent>
      )}
      {comments.length > 0 && <CaseCommentList comments={comments} />}
    </Card>
  )
}

/** A new comment, written and added at once, for the case's opener: in the case's Comments card, or its sheet. */
export function CaseCommentForm({ mid, c }: { mid: string; c: RiskCase }) {
  const { addCaseComment } = useTitan()
  const [draft, setDraft] = React.useState("")
  const [length, setLength] = React.useState(0)
  // Shown when Add Comment is pressed with no comment, and gone as soon as it changes (ds5 Errors and Validation).
  const [error, setError] = React.useState("")
  // The editor keeps its own text: a new key empties it after a comment is added.
  const [editorKey, setEditorKey] = React.useState(0)
  const id = `case-new-comment-${c.id}`
  return (
    <form
      className="flex flex-col items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (isBlank(draft)) {
          setError("Enter a comment.")
          document.getElementById(id)?.focus()
          return
        }
        recordRichTextUsage(draft)
        addCaseComment(mid, c.id, draft)
        toast.success("Comment added.")
        setDraft("")
        setLength(0)
        setEditorKey((k) => k + 1)
      }}
    >
      <Field data-invalid={Boolean(error)} className="gap-2">
        <span id={`${id}-label`} className="sr-only">
          Add a comment
        </span>
        <RichTextEditor
          key={editorKey}
          id={id}
          labelId={`${id}-label`}
          placeholder="e.g. Asked the merchant why keyed sales rose."
          maxLength={COMMENT_MAX}
          value={draft}
          invalid={Boolean(error)}
          onChange={(html, n) => {
            setDraft(html)
            setLength(n)
            setError("")
          }}
        />
        <FieldError>{error}</FieldError>
        <CommentCount length={length} />
      </Field>
      {/* Enabled while the comment is empty: pressing it says what is missing (ds5: keep the save button enabled). */}
      <Button type="submit">Add Comment</Button>
    </form>
  )
}

/** The case's Activity Log, newest first, as the merchant's: who opened it, each comment, and each edit in Titan. */
export function CaseActivityLogCard({ mid, c }: { mid: string; c: RiskCase }) {
  const { activity } = useTitan()
  const log = React.useMemo(() => caseLog(c, activity[mid] ?? []), [c, activity, mid])
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity Log</CardTitle>
      </CardHeader>
      {/* A timeline, as the merchant's Activity Log: 16px between entries, the line under each picture joining them. */}
      <ItemGroup className="gap-4">
        {log.map((a, i) => (
          <ActivityItem key={a.id} entry={a} last={i === log.length - 1} />
        ))}
      </ItemGroup>
    </Card>
  )
}

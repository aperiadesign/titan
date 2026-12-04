"use client"

import * as React from "react"
import { Lock } from "lucide-react"

import { Alert, AlertDescription, AlertTitle, Badge, Button, toast } from "aperia-ds5"
import { Checkbox } from "aperia-ds5"
import { Field, FieldError, FieldLabel, FieldSet } from "aperia-ds5"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "aperia-ds5"
import { Textarea } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { CURRENT_USER, DISPOSITIONS, REPORT_DATE, type WorkState } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { MEANING_ALERT, STATUS_BADGE, STATUS_LABEL, StatusBadge } from "./badges"

const POPOVER_WIDTH = 360

/** Whether the work is a lock someone else holds: WIP, assigned to another user. */
export const lockedByOther = (work: WorkState) => work.status === "wip" && !!work.assignee && work.assignee !== CURRENT_USER.name

/**
 * A merchant's Work Status, in either system. WIP is held by one person: held by you, the badge has no icon; held by someone else, it
 * carries a lock, and names who holds it on hover. Only someone else's lock has a mark, so it stands out.
 */
export function WorkStatusBadge({ work }: { work: WorkState }) {
  // Your own lock: no icon, so someone else's stands out, but its hover says it is yours.
  if (work.status === "wip" && !lockedByOther(work))
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge tabIndex={0} className={STATUS_BADGE.wip} aria-label="WIP, locked by you">
            {STATUS_LABEL.wip}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>Locked by you</TooltipContent>
      </Tooltip>
    )
  if (!lockedByOther(work)) return <StatusBadge status={work.status} />
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge tabIndex={0} className={STATUS_BADGE.wip} aria-label={`WIP, locked by ${work.assignee}`}>
          <Lock />
          {STATUS_LABEL.wip}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>Locked by {work.assignee}</TooltipContent>
    </Tooltip>
  )
}

/**
 * The merchant page's notice when someone else holds the merchant, in Titan or in VisionWeb: their lock stands until
 * they unlock it or give it its dispositions, so the page is view only. An alert, as it is a state that lasts while the
 * page is open.
 */
export function WorkLockBanner({ work, system }: { work?: WorkState; system: "Mastercard" | "VisionWeb" }) {
  if (!work || !lockedByOther(work)) return null
  return (
    // In progress's banner, so it reads with the locked WIP badge. Then when it was locked.
    <Alert role="status" className={MEANING_ALERT.progress}>
      <Lock />
      <AlertTitle>
        Locked by {work.assignee}
        {system === "VisionWeb" && " in VisionWeb"}
      </AlertTitle>
      {work.at && (
        <AlertDescription>
          {REPORT_DATE} {work.at}
        </AlertDescription>
      )}
    </Alert>
  )
}

/**
 * The merchant page's work actions, by where its work stands. It works the merchant, not one queue's alert: what it
 * sets covers every Mastercard alert the merchant has in today's cycles so far, in every queue.
 * - Unworked: Work Merchant, which locks it to you in WIP.
 * - Worked, by anyone: a worked merchant is unlocked, so anyone can Rework Merchant, such as a manager correcting it,
 *   or its worker fixing a mistake. It locks it to you in WIP again and asks for no reason.
 * - WIP, locked to you: Unlock Merchant, which releases it to Unworked (one flow, whether it was worked before or not:
 *   a reworked merchant's dispositions go), then Set Disposition, the main action, last.
 * - WIP locked to someone else: nothing. The page is view only, and its banner says who holds it.
 */
export function WorkActions({ mid }: { mid: string }) {
  const { merchantWork, lockMerchant, unlockMerchant } = useTitan()
  const work = merchantWork(mid)
  const mine = work.assignee === CURRENT_USER.name

  if (work.status === "unworked" || work.status === "worked")
    return (
      // Rework is a correction, not the next step, so it steps back to Outline; Work Merchant stays the primary action.
      <Button
        variant={work.status === "worked" ? "outline" : "default"}
        onClick={() => {
          lockMerchant(mid)
          toast.success("Merchant locked to you.")
        }}
      >
        {work.status === "worked" ? "Rework Merchant" : "Work Merchant"}
      </Button>
    )
  if (work.status === "wip" && mine)
    return (
      <>
        <Button
          variant="outline"
          onClick={() => {
            unlockMerchant(mid)
            toast.success("Merchant unlocked.")
          }}
        >
          Unlock Merchant
        </Button>
        <DispositionPopover mid={mid} />
      </>
    )
  return null
}

/** Set Disposition: one or more dispositions, and an optional note, for the merchant you hold. Setting it makes the merchant Worked. */
function DispositionPopover({ mid }: { mid: string }) {
  const { submitDisposition, addNote } = useTitan()
  const uid = React.useId()
  const [open, setOpen] = React.useState(false)
  const [picked, setPicked] = React.useState<string[]>([])
  const [noteText, setNoteText] = React.useState("")
  // Shown when Save is pressed with nothing picked, and gone as soon as a disposition is picked (ds5 Errors and Validation).
  const [error, setError] = React.useState("")

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Opening starts the form empty.
        if (next) {
          setPicked([])
          setNoteText("")
          setError("")
        }
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>
        <Button>Set Disposition</Button>
      </PopoverTrigger>
      {/* At the page's right edge, lined up with the button's end. Two sections, each with its own 12px padding (a
          popover's p-3), so the divider between them runs the popover's full width: the dispositions, then the note and
          the buttons. */}
      <PopoverContent align="end" className="gap-0 p-0" style={{ width: POPOVER_WIDTH }}>
        <PopoverHeader className="px-3 pt-3">
          {/* The list it holds, as a section heading names it; the actions are the buttons. */}
          <PopoverTitle>Dispositions</PopoverTitle>
        </PopoverHeader>
        <form
          className="flex flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (picked.length === 0) {
              setError("Pick at least one disposition.")
              document.getElementById(`${uid}-${DISPOSITIONS[0]}`)?.focus()
              return
            }
            // In the list's order, whatever order they were picked in.
            const dispositions = DISPOSITIONS.filter((d) => picked.includes(d))
            submitDisposition(mid, dispositions)
            // An optional note goes to the merchant's Notes, with the change it was written with.
            if (noteText.trim()) addNote(mid, noteText.trim(), { change: `Changed to Worked · ${dispositions.join(", ")}` })
            toast.success(dispositions.length === 1 ? "Disposition saved." : "Dispositions saved.")
            setOpen(false)
          }}
        >
          {/* One or more: a checkbox each. */}
          <FieldSet aria-label="Dispositions" aria-invalid={Boolean(error)} data-invalid={Boolean(error)} className="p-3">
            {DISPOSITIONS.map((d) => (
              <Field key={d} orientation="horizontal">
                <Checkbox
                  id={`${uid}-${d}`}
                  checked={picked.includes(d)}
                  aria-invalid={Boolean(error)}
                  onCheckedChange={(v) => {
                    setPicked((p) => (v === true ? [...p, d] : p.filter((x) => x !== d)))
                    setError("")
                  }}
                />
                <FieldLabel htmlFor={`${uid}-${d}`} className="font-normal">
                  {d}
                </FieldLabel>
              </Field>
            ))}
            <FieldError>{error}</FieldError>
          </FieldSet>
          <div className="flex flex-col gap-3 border-t p-3">
            <Field>
              <FieldLabel htmlFor={`note-${uid}`}>Note (Optional)</FieldLabel>
              <Textarea id={`note-${uid}`} rows={3} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            </Field>
            {/* A popover's form ends with Cancel in Outline, then the action. */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              {/* Enabled with nothing picked: pressing it says what is missing (ds5: keep the save button enabled). */}
              <Button type="submit">
                Save
              </Button>
            </div>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

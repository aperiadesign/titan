"use client"

import * as React from "react"
import { Ellipsis, Lock } from "lucide-react"

import { Alert, AlertDescription, AlertTitle, Badge, Button, toast } from "aperia-ds5"
import { Checkbox } from "aperia-ds5"
import { Field, FieldError, FieldLabel, FieldSet } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import { Popover, PopoverAnchor, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "aperia-ds5"
import { Textarea } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { CURRENT_USER, DISPOSITIONS, type WorkState } from "@/lib/data"
import { useReportDay, useTitan } from "@/lib/store"
import { cn } from "@/lib/utils"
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
  const reportDay = useReportDay()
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
          {reportDay} {work.at}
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

/**
 * A merchant's work actions in a list row (Alerted Merchants; owner, 2026-12-18): Merchant Details' own, for the
 * merchant as a whole, in the row's More actions menu, as aperia-ds5's Data Table puts a row's actions. Set Disposition
 * opens Merchant Details' disposition popover at the row's ⋯. A merchant someone else holds has none, so no ⋯.
 */
export function RowWorkMenu({ mid, name }: { mid: string; name: string }) {
  const { merchantWork, lockMerchant, unlockMerchant } = useTitan()
  const work = merchantWork(mid)
  const [disposing, setDisposing] = React.useState(false)
  const toPopover = React.useRef(false)
  if (work.status === "wip" && work.assignee !== CURRENT_USER.name) return null

  const lock = () => {
    lockMerchant(mid)
    toast.success("Merchant locked to you.")
  }
  const menu = (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Expanded while its menu, or the disposition popover it opened, is open: the row stays active (ds5 marks a row
              holding an expanded control), so it is clear which merchant is being worked. */}
          <DropdownMenuTrigger asChild {...(disposing && { "aria-expanded": true })}>
            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${name}`}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>More Actions</TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="end"
        // Set Disposition opens its popover once the menu has closed, and the popover takes focus, not the ⋯: opened
        // while the menu closes, the popover takes the menu's closing for a click away.
        onCloseAutoFocus={(e) => {
          if (!toPopover.current) return
          e.preventDefault()
          toPopover.current = false
          setDisposing(true)
        }}
      >
        {work.status === "wip" ? (
          <>
            <DropdownMenuItem
              onSelect={() => {
                unlockMerchant(mid)
                toast.success("Merchant unlocked.")
              }}
            >
              Unlock Merchant
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                toPopover.current = true
              }}
            >
              Set Disposition
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onSelect={lock}>{work.status === "worked" ? "Rework Merchant" : "Work Merchant"}</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
  if (work.status !== "wip") return menu
  return (
    <DispositionPopover mid={mid} open={disposing} onOpenChange={setDisposing}>
      <PopoverAnchor asChild>
        <span className="inline-flex">{menu}</span>
      </PopoverAnchor>
    </DispositionPopover>
  )
}

/** Set Disposition: one or more dispositions, and an optional note, for the merchant you hold. Setting it makes the merchant Worked. */
function DispositionPopover({
  mid,
  open: shown,
  onOpenChange,
  children,
}: {
  mid: string
  /** Opened from elsewhere, such as a row's menu, at `children`, a PopoverAnchor; else its own Set Disposition button. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}) {
  const { submitDisposition, addNote } = useTitan()
  const uid = React.useId()
  const [ownOpen, setOwnOpen] = React.useState(false)
  const open = shown ?? ownOpen
  const setOpen = onOpenChange ?? setOwnOpen
  // Closing, by Save, Cancel or a click away, leaves the form empty for the next opening.
  const close = () => {
    setPicked([])
    setNoteText("")
    setError("")
    setOpen(false)
  }
  const [picked, setPicked] = React.useState<string[]>([])
  const [noteText, setNoteText] = React.useState("")
  // Shown when Save is pressed with nothing picked, and gone as soon as a disposition is picked (ds5 Errors and Validation).
  const [error, setError] = React.useState("")

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
    >
      {children ?? (
        <PopoverTrigger asChild>
          <Button>Set Disposition</Button>
        </PopoverTrigger>
      )}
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
            close()
          }}
        >
          {/* One or more: a checkbox each, in a box drawn as the Note's textarea is, so the list reads as one field
              however many dispositions the client has: it grows with them up to the textarea's tallest (max-h-60), then
              scrolls inside, so the note and the buttons stay in view. Red ring while nothing is picked on Save. */}
          <FieldSet aria-label="Dispositions" aria-invalid={Boolean(error)} data-invalid={Boolean(error)} className="p-3">
            <div
              className={cn(
                "flex max-h-60 flex-col gap-3 overflow-y-auto rounded-lg bg-control px-2.5 py-2 shadow-sm ring-[0.5px] ring-input",
                error && "inset-ring-1 inset-ring-destructive ring-3 ring-destructive/20 dark:ring-destructive/40"
              )}
            >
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
            </div>
            <FieldError>{error}</FieldError>
          </FieldSet>
          <div className="flex flex-col gap-3 border-t p-3">
            <Field>
              <FieldLabel htmlFor={`note-${uid}`}>Note (Optional)</FieldLabel>
              <Textarea id={`note-${uid}`} rows={3} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            </Field>
            {/* A popover's form ends with Cancel in Outline, then the action. */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close}>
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

"use client"

import * as React from "react"
import { Ellipsis, Inbox, Pencil, Trash2 } from "lucide-react"

import { Button, Field, FieldError, Textarea, toast } from "aperia-ds5"
import { ItemTitle } from "aperia-ds5"
import { Card, CardContent, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "aperia-ds5"
import { CURRENT_USER, getQueue, type Activity, type Note } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { canChangeNote } from "@/lib/cases"
import { QueueSourceLogo } from "./vw-logo"
import { AuthorItem, AuthorList } from "./author-item"

/** One note, an AuthorItem: the author's picture, name and when, its More Actions at the row's end, and under them the
 *  note with where it was written (Aperia Risk or VisionWeb). */
function NoteItem({ mid, note }: { mid: string; note: Note }) {
  const { updateNote, deleteNote } = useTitan()
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(note.body)
  const [confirming, setConfirming] = React.useState(false)
  // Made here or in VisionWeb alike: the user's VisionWeb permissions decide (canChangeNote).
  const editable = canChangeNote(note, CURRENT_USER.name)

  return (
    <AuthorItem
      author={note.author}
      title={<ItemTitle>{note.author}</ItemTitle>}
      time={note.dateTime}
      source={note.source === "VisionWeb" ? "VisionWeb" : "Aperia Risk"}
      actions={editable && !editing && (
          <>
          {/* One More Actions menu, so the name and time keep the column's width. */}
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`More actions for the note from ${note.author}`}>
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>More Actions</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEditing(true)}>
                <Pencil /> Edit Note
              </DropdownMenuItem>
              {/* Every delete is confirmed (aperia-ds5 Confirmations and Delete). */}
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
                <Trash2 /> Delete Note
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Opens over the page, from Delete Note. */}
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm Delete Note</AlertDialogTitle>
                <AlertDialogDescription>This permanently deletes the note from Aperia Risk and VisionWeb.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    deleteNote(mid, note.id)
                    toast.success("Note deleted.")
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          </>
      )}
    >
        {editing ? (
          <div className="flex w-full flex-col gap-2">
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Edit note" />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraft(note.body)
                  setEditing(false)
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!draft.trim()}
                onClick={() => {
                  updateNote(mid, note.id, draft.trim())
                  toast.success("Note updated.")
                  setEditing(false)
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 flex-col items-start gap-1">
            {/* The note; under it, what it went with: its queue and the status change (Mark Work). */}
            <p className="text-sm break-words">{note.body}</p>
            {note.queueId && (
              <span className="text-muted-foreground inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs">
                <QueueSourceLogo queue={getQueue(note.queueId)} size="small" />
                <span className="truncate">{getQueue(note.queueId)?.name}</span>
              </span>
            )}
            {note.change && <span className="text-muted-foreground text-xs">{note.change}</span>}
          </div>
        )}
    </AuthorItem>
  )
}

/** One line of the Activity Log, an AuthorItem as a timeline: "[Someone or System] did something.", the name in medium
 *  and the rest regular, then when, and the queue that alerted, the dispositions set or a deleted note, in full. */
export function ActivityItem({ entry }: { entry: Activity }) {
  const queue = entry.queueId ? getQueue(entry.queueId) : undefined
  return (
    <AuthorItem
      author={entry.actor}
      title={
        // A sentence that wraps, not a one-line title: all of it in one span, as ItemTitle keeps loose text to one line
        // that ends in "…" (endWithEllipsis), which broke the line inside the actor's name. Raised with aperia-ds5.
        <ItemTitle className="block font-normal">
          <span>
            <span className="font-medium">{entry.actor ?? "System"}</span> {entry.action}
            {/* A status change's "from" and "to" step back, so the two statuses read first. */}
            {entry.change ? (
              <>
                {" "}
                <span className="text-muted-foreground">from</span> {entry.change.from}{" "}
                <span className="text-muted-foreground">to</span> {entry.change.to}.
              </>
            ) : null}
          </span>
        </ItemTitle>
      }
      time={entry.dateTime}
      // Where a person did it; System's alerts say where on their queue's line.
      source={entry.source && (entry.source === "VisionWeb" ? "VisionWeb" : "Aperia Risk")}
    >
      {(queue || entry.detail) && (
      <div className="flex min-w-0 flex-col items-start gap-1">
        {/* What was done, in full, as a note's text; then the queue that alerted, as context. */}
        {entry.detail && <p className="text-sm break-words">{entry.detail}</p>}
        {queue && (
          <span className="text-muted-foreground inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs">
            <QueueSourceLogo queue={queue} size="small" />
            <span className="truncate">{queue.name}</span>
          </span>
        )}
      </div>
      )}
    </AuthorItem>
  )
}

/** The merchant's notes and Activity Log, newest first, in the page's side column, a tab each. Notes: add a note (it is
 *  sent to VW), and read the notes written here and in VW. Activity Log: its alerts and every change to its work. */
export function MerchantNotes({ mid }: { mid: string }) {
  const { notes, activity, addNote } = useTitan()
  const [tab, setTab] = React.useState<"notes" | "activity">("notes")
  const [draft, setDraft] = React.useState("")
  // Shown when Add Note is pressed with no note, and gone as soon as the note changes (ds5 Errors and Validation).
  const [error, setError] = React.useState("")
  const noteId = React.useId()
  const list = notes[mid] ?? []
  const log = activity[mid] ?? []

  const empty = (title: string) => (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Inbox />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes and Activity Log</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "notes" | "activity")}>
          <TabsList>
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="activity">Activity Log</TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "notes" && (
          <form
            className="flex flex-col items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.trim()) {
                setError("Enter a note.")
                document.getElementById(noteId)?.focus()
                return
              }
              addNote(mid, draft.trim())
              toast.success("Note added.")
              setDraft("")
            }}
          >
            <Field data-invalid={Boolean(error)}>
              <Textarea
                id={noteId}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value)
                  setError("")
                }}
                rows={3}
                aria-label="Add a note"
                aria-invalid={Boolean(error)}
              />
              <FieldError>{error}</FieldError>
            </Field>
            {/* Enabled while the note is empty: pressing it says what is missing (ds5: keep the save button enabled). */}
            <Button type="submit">
              Add Note
            </Button>
          </form>
        )}
        {tab === "notes" && list.length === 0 && empty("No Notes")}
        {tab === "activity" && log.length === 0 && empty("No Activity")}
      </CardContent>
      {/* 16px under the last entry, so it does not sit on the card's edge (owner, 2026-12-09; set in Figma 2026-12-08). */}
      {tab === "notes" && list.length > 0 && (
        <AuthorList className="pb-4" items={list} render={(n) => <NoteItem mid={mid} note={n} />} />
      )}
      {tab === "activity" && log.length > 0 && (
        <AuthorList className="pb-4" items={log} render={(a) => <ActivityItem entry={a} />} />
      )}
    </Card>
  )
}

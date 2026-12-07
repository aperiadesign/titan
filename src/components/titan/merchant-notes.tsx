"use client"

import * as React from "react"
import { Ellipsis, Inbox, Pencil, Settings, Trash2 } from "lucide-react"

import { Avatar, AvatarFallback, Badge, Button, Field, FieldError, Separator, Textarea, toast } from "aperia-ds5"
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { cn } from "@/lib/utils"
import { avatarColors } from "@/lib/avatar-colors"
import { Card, CardContent, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import { CURRENT_USER, getQueue, type Activity, type Note } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { QueueSourceLogo } from "./vw-logo"

/** One note, as a library Item: the author's picture, name and when, its actions at the end, and the note itself across
 *  the item's full width with where it was written (Aperia Risk or VisionWeb). */
function NoteItem({ mid, note }: { mid: string; note: Note }) {
  const { updateNote, deleteNote } = useTitan()
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(note.body)
  const editable = note.author === CURRENT_USER.name && note.source === "Titan"

  return (
    // The avatar centres on the name and time (the Item would pin it to the top), and the note sits close under them.
    <Item className="flex-wrap gap-y-2">
      <ItemMedia className="self-center">
        <Avatar colors={avatarColors(note.author)} label={note.author}>
          <AvatarFallback>{initials(note.author)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent className="gap-0">
        <ItemTitle>{note.author}</ItemTitle>
        <ItemDescription>{note.dateTime}</ItemDescription>
      </ItemContent>
      {editable && !editing && (
        <ItemActions className="self-center">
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
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => {
                  deleteNote(mid, note.id)
                  toast.success("Note deleted.")
                }}
              >
                <Trash2 /> Delete Note
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </ItemActions>
      )}
      <ItemFooter className="basis-full">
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
            {/* The note first; under it, where it was written: its queue and the status change it went with (Mark
                Work), then its system. */}
            <p className="mb-1 text-sm break-words">{note.body}</p>
            {note.queueId && (
              <span className="text-muted-foreground inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs">
                <QueueSourceLogo queue={getQueue(note.queueId)} size="small" />
                <span className="truncate">{getQueue(note.queueId)?.name}</span>
              </span>
            )}
            {note.change && <span className="text-muted-foreground text-xs">{note.change}</span>}
            <Badge variant="secondary" className="mt-1">{note.source === "VisionWeb" ? "VisionWeb" : "Aperia Risk"}</Badge>
          </div>
        )}
      </ItemFooter>
    </Item>
  )
}

/** One line of the Activity Log, as a timeline: "[Someone or System] did something.", the name in medium and the rest
 *  regular, then when, and the queue that alerted, the dispositions set or a deleted note, in full. A person shows their
 *  picture; System, a gear. Under it a line runs to the entry's bottom edge (no bottom padding, so it reaches it), toward
 *  the next entry; the last has none. */
export function ActivityItem({ entry, last }: { entry: Activity; last: boolean }) {
  const queue = entry.queueId ? getQueue(entry.queueId) : undefined
  return (
    <Item className={cn(!last && "pb-0")}>
      {/* The picture's column stretches the entry's height, so the line under it can fill it. */}
      <ItemMedia className="flex-col justify-start gap-2 group-has-data-[slot=item-description]/item:self-stretch">
        {entry.actor ? (
          // The same size as a note's avatar, ds5's default (scripts/author-avatar.test.mjs).
          <Avatar colors={avatarColors(entry.actor)} label={entry.actor}>
            <AvatarFallback>{initials(entry.actor)}</AvatarFallback>
          </Avatar>
        ) : (
          // The gear in a muted circle the avatar's size, so every line's title starts on one edge.
          <span className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-full">
            <Settings className="size-4" />
          </span>
        )}
        {/* The ds Separator stretches itself; centred, it runs under the picture's middle. It reaches on past the entry,
            through the list's 16px gap and the next entry's 12px above its picture (10px padding and the picture's 2px
            drop), to stop 8px above the next picture, as it starts 8px below this one: 16 + 12 − 8 = 20. */}
        {!last && <Separator orientation="vertical" className="-mb-[20px] min-h-0 flex-1 data-vertical:self-center" />}
      </ItemMedia>
      <ItemContent>
        {/* The sentence and its time sit close, as a note's name and time do; what follows keeps ItemContent's gap. */}
        <div className="flex flex-col">
          {/* A sentence that wraps, not a one-line title: all of it in one span, as ItemTitle keeps loose text to one
              line that ends in "…" (endWithEllipsis), which broke the line inside the actor's name. Raised with
              aperia-ds5. */}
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
          <ItemDescription>{entry.dateTime}</ItemDescription>
        </div>
        {queue && (
          <span className="text-muted-foreground inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs">
            <QueueSourceLogo queue={queue} size="small" />
            <span className="truncate">{queue.name}</span>
          </span>
        )}
        {entry.detail && <span className="text-muted-foreground text-xs break-words">{entry.detail}</span>}
        {/* Where a person did it, as on a note; System's alerts show their queue's logo instead. */}
        {entry.source && (
          <Badge variant="secondary">
            {entry.source === "VisionWeb" ? "VisionWeb" : "Aperia Risk"}
          </Badge>
        )}
      </ItemContent>
    </Item>
  )
}

/** A list of items straight in the card, so they run to its edges with their text on the card's line. */
function ItemList<T extends { id: string }>({ items, render }: { items: T[]; render: (item: T) => React.ReactNode }) {
  return (
    <ItemGroup>
      {items.map((item, i) => (
        <React.Fragment key={item.id}>
          {i > 0 && <ItemSeparator />}
          {render(item)}
        </React.Fragment>
      ))}
    </ItemGroup>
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
      {tab === "notes" && list.length > 0 && <ItemList items={list} render={(n) => <NoteItem mid={mid} note={n} />} />}
      {tab === "activity" && log.length > 0 && (
        // A timeline: 16px between entries and no separators, the line under each picture joining them.
        <ItemGroup className="gap-4">
          {log.map((a, i) => (
            <ActivityItem key={a.id} entry={a} last={i === log.length - 1} />
          ))}
        </ItemGroup>
      )}
    </Card>
  )
}

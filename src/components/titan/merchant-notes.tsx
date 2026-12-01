"use client"

import * as React from "react"
import { Ellipsis, Inbox, Pencil, Trash2 } from "lucide-react"

import { Avatar, AvatarFallback, Badge, Button, Textarea, toast } from "aperia-ds5"
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { avatarColors } from "@/lib/avatar-colors"
import { Card, CardContent, CardHeader, CardTitle } from "aperia-ds5"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "aperia-ds5"
import { CURRENT_USER, getQueue, type Note } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { McLogo } from "./mc-logo"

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
        <Avatar size="lg" colors={avatarColors(note.author)} label={note.author}>
          <AvatarFallback>{initials(note.author)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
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
                {getQueue(note.queueId)?.poweredBy === "Mastercard" && <McLogo className="h-2.5" />}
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

/** The merchant's notes, newest first, in the page's side column: add a note (it is sent to VW), and read the notes
 *  written here and in VW. */
export function MerchantNotes({ mid }: { mid: string }) {
  const { notes, addNote } = useTitan()
  const [draft, setDraft] = React.useState("")
  const list = notes[mid] ?? []

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Notes</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex flex-col items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!draft.trim()) return
            addNote(mid, draft.trim())
            toast.success("Note added.")
            setDraft("")
          }}
        >
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} aria-label="Add a note" />
          <Button type="submit" disabled={!draft.trim()}>
            Add Note
          </Button>
        </form>
        {list.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Inbox />
              </EmptyMedia>
              <EmptyTitle>No Notes</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
      {list.length > 0 && (
        // Straight in the card, so the items run to its edges with their text on the card's line.
        <ItemGroup>
          {list.map((n, i) => (
            <React.Fragment key={n.id}>
              {i > 0 && <ItemSeparator />}
              <NoteItem mid={mid} note={n} />
            </React.Fragment>
          ))}
        </ItemGroup>
      )}
    </Card>
  )
}

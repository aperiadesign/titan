"use client"

import * as React from "react"
import { Settings } from "lucide-react"

import { Avatar, AvatarFallback, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { avatarColors } from "@/lib/avatar-colors"

/**
 * One entry someone wrote or did, the one pattern of a note, a case comment and an Activity Log entry (owner,
 * 2026-12-07; scripts/author-item.test.mjs):
 *
 * - A small avatar (24px) on the title's line; System, a gear the same size.
 * - A header row: the title (a name, or a sentence) with its time right under it, and the entry's actions at the row's
 *   end, so the slot is there for every list, and the title stops short of it.
 * - The body under the header, from the title's edge: indented past the avatar, never boxed (a muted box was tried and
 *   barely showed in Dark, and took a phone's width), so long text keeps the width.
 * - At most 768px wide (max-w-3xl), about 90 characters a line, so in a wide card the action stays near the text and
 *   long comments stay readable. A narrow card is narrower already.
 *
 * Entries sit in an AuthorList, a divider between each.
 */
export function AuthorItem({
  author,
  title,
  time,
  actions,
  children,
}: {
  /** Who wrote or did it; none for System. */
  author?: string
  /** An ItemTitle: the author's name, or the sentence of what they did. */
  title: React.ReactNode
  time: React.ReactNode
  /** Buttons or a More Actions menu, at the end of the title's row. */
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <Item className="max-w-3xl">
      {/* The avatar centres on the title's line: ds5 drops an item's picture 2px when it has a description, which sat
          the 24px avatar low, so the drop is undone. */}
      <ItemMedia className="group-has-data-[slot=item-description]/item:-translate-y-0.5">
        {author ? (
          <Avatar size="sm" colors={avatarColors(author)} label={author}>
            <AvatarFallback>{initials(author)}</AvatarFallback>
          </Avatar>
        ) : (
          <span className="bg-muted text-muted-foreground flex size-6 items-center justify-center rounded-full" aria-hidden>
            <Settings className="size-3.5" />
          </span>
        )}
      </ItemMedia>
      <ItemContent className="gap-2">
        <div className="flex items-start gap-2">
          {/* The title and its time sit close, with no gap between their lines. */}
          <div className="flex min-w-0 flex-1 flex-col">
            {title}
            <ItemDescription>{time}</ItemDescription>
          </div>
          {/* Lifted 4px so a 28px button centres on the title's line, as the avatar does. */}
          {actions && <ItemActions className="-mt-1">{actions}</ItemActions>}
        </div>
        {children}
      </ItemContent>
    </Item>
  )
}

/** A list of AuthorItems straight in a card, so they run to its edges, with a divider between each: the one way notes,
 *  comments and Activity Log entries are separated (owner, 2026-12-07; it was a line joining the Activity Log's avatars). */
export function AuthorList<T extends { id: string }>({ items, render }: { items: T[]; render: (item: T) => React.ReactNode }) {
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

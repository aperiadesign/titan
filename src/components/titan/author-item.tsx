"use client"

import * as React from "react"
import { Settings } from "lucide-react"

import { Avatar, AvatarFallback, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, Separator } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { avatarColors } from "@/lib/avatar-colors"
import { cn } from "@/lib/utils"

/** Whether an entry in an AuthorList draws the line down to the next entry's avatar: every one but the last. */
const LineContext = React.createContext(false)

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
 * Entries sit in an AuthorList, a line joining their avatars.
 */
export function AuthorItem({
  author,
  title,
  time,
  source,
  actions,
  children,
}: {
  /** Who wrote or did it; none for System. */
  author?: string
  /** An ItemTitle: the author's name, or the sentence of what they did. */
  title: React.ReactNode
  time: React.ReactNode
  /** Where it was written or done, such as VisionWeb: a detail of the entry, as its time is, so it follows the time as
   *  plain text, not a badge (a Badge is a record's state). None for System, whose queue line says where. */
  source?: string
  /** Buttons or a More Actions menu, at the end of the title's row. */
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  const line = React.useContext(LineContext)
  return (
    // Above another entry, no bottom padding, so the line under the avatar reaches the entry's bottom edge.
    <Item className={cn("@container/entry max-w-3xl", line && "pb-0")}>
      {/* The avatar centres on the title's line: ds5 drops an item's picture 2px when it has a description, which sat
          the 24px avatar low, so the drop is undone. The column stretches the item's height, so a line can fill it. */}
      <ItemMedia className="flex-col justify-start gap-2 group-has-data-[slot=item-description]/item:-translate-y-0.5 group-has-data-[slot=item-description]/item:self-stretch">
        {author ? (
          <Avatar size="sm" colors={avatarColors(author)} label={author}>
            <AvatarFallback>{initials(author)}</AvatarFallback>
          </Avatar>
        ) : (
          <span className="bg-muted text-muted-foreground flex size-6 items-center justify-center rounded-full" aria-hidden>
            <Settings className="size-3.5" />
          </span>
        )}
        {/* The ds Separator stretches itself; centred, it runs under the avatar's middle, on past the entry through the
            list's 16px gap, to stop 8px above the next avatar as it starts 8px below this one (measured in the
            browser; scripts/author-item.test.mjs). */}
        {line && <Separator orientation="vertical" className="-mb-[20px] min-h-0 flex-1 data-vertical:self-center" />}
      </ItemMedia>
      <ItemContent className="gap-2">
        <div className="flex items-start gap-2">
          {/* The title and its time sit close, with no gap between their lines. */}
          <div className="flex min-w-0 flex-1 flex-col">
            {title}
            {/* The source follows the time on one line, "10/28/2026 06:40 PM · VisionWeb". In a narrow entry (under 20rem,
                as the merchant's side column) the two would not fit, and wrapping broke the line at a random place
                with a "·" leading the next (owner, 2026-12-07): there they stack, the time, then the source under it. */}
            <ItemDescription className="whitespace-normal">
              <span className="block whitespace-nowrap @min-[20rem]/entry:inline">{time}</span>
              {source && (
                <span className="block truncate @min-[20rem]/entry:inline">
                  <span className="hidden @min-[20rem]/entry:inline"> · </span>
                  {source}
                </span>
              )}
            </ItemDescription>
          </div>
          {/* Lifted 4px so a 28px button centres on the title's line, as the avatar does. */}
          {actions && <ItemActions className="-mt-1">{actions}</ItemActions>}
        </div>
        {children}
      </ItemContent>
    </Item>
  )
}

/** A list of AuthorItems straight in a card, so they run to its edges: 16px between entries and a line joining their
 *  avatars, the one way notes, comments and Activity Log entries are separated (owner, 2026-12-07: dividers were tried
 *  for notes and comments, and the line kept for all three). */
export function AuthorList<T extends { id: string }>({
  items,
  render,
  className,
}: {
  items: T[]
  render: (item: T) => React.ReactNode
  className?: string
}) {
  return (
    <ItemGroup className={cn("gap-4", className)}>
      {items.map((item, i) => (
        <LineContext.Provider key={item.id} value={i < items.length - 1}>
          {render(item)}
        </LineContext.Provider>
      ))}
    </ItemGroup>
  )
}

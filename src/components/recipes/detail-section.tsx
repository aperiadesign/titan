// A record's facts: label and value rows in a detail sheet or card. A fact, the label over its value, is `PageProperty`.
// Missing values are `EmptyValue`; an empty optional field is `NoneText` ("No priority").

import { cn } from "@/lib/utils"

// From 19rem the block lays its rows side by side (a 9rem label and a value as wide); below it, label over value. Each
// class is written out in full (@min-[19rem]/detail:…), as Tailwind only finds whole class names.

/**
 * One label and value. With room (19rem), side by side in two columns, values left-aligned so a column of them reads
 * down; the label is one line that ends in "…". Without it, the label over its value, and short facts pair up two to a
 * row; a `wide` one (an address, a list) takes the whole row. The value is the record's own detail, so it shows in full
 * and wraps inside its column (`wrap-anywhere`), even a website, an email or an ID with no spaces.
 */
export function DetailRow({
  label,
  wide,
  children,
}: {
  label: string
  /** A long value, such as an address, a website or a list: a whole row of its own when the rows stack. */
  wide?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        // Stacked: its label and value are two rows shared with the fact beside it (subgrid), so a label that wraps keeps
        // both values on one line.
        "row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0.5",
        "@min-[19rem]/detail:row-span-1 @min-[19rem]/detail:grid-rows-none @min-[19rem]/detail:grid-cols-[minmax(0,9rem)_minmax(0,1fr)] @min-[19rem]/detail:items-baseline @min-[19rem]/detail:gap-4 @min-[19rem]/detail:py-1",
        wide && "col-span-full"
      )}
    >
      <dt className="text-muted-foreground wrap-break-word @min-[19rem]/detail:truncate">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}

/** A block of `DetailRow`s, which lay out by the block's own width. Inside a tab, the tab names the block, so the heading
 * is optional. */
export function DetailSection({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <section className="@container/detail flex flex-col gap-1">
      {title && <h3 className="text-sm font-semibold">{title}</h3>}
      {/* Stacked, two columns of at least 6rem (a card 208px wide and up) where they fit, one where they don't; with room, one row per fact. */}
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-4 gap-y-3 text-sm @min-[19rem]/detail:grid-cols-1 @min-[19rem]/detail:gap-0">
        {children}
      </dl>
    </section>
  )
}

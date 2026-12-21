"use client"

import {
  Button,
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "aperia-ds5"
import { MC_REASON_CODES } from "@/lib/data"

/** Descriptions come from source data; always show them with a capital first letter. */
const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Mastercard's description of a code, as it wrote it, with a capital first letter. */
export const reasonDescription = (code: string) => sentenceCase(MC_REASON_CODES[code]?.description ?? "")

/** A code's pattern, the words its column shows, sorts and filters by ("" for a code not on Mastercard's list). */
export const reasonPattern = (code: string) => MC_REASON_CODES[code]?.pattern ?? ""

/**
 * An MC reason code as both grids and the merchant's transactions read it (owner, 2026-12-10, 2026-12-11): its pattern first, then the code in the outline
 * button every cell that opens something in place uses (Queues, Parameters, Dispositions). It opens the code and its
 * type as the heading, then Mastercard's description.
 */
export function ReasonPattern({ code, stacked = false }: { code: string; stacked?: boolean }) {
  const reason = MC_REASON_CODES[code]
  if (!reason) return <span className="text-muted-foreground">—</span>
  return (
    // Stacked where there is room for the whole pattern, such as under the MC Score (owner, 2026-12-18): the pattern in
    // full, the code button under it. In a grid cell they share one line and the pattern is cut short.
    <span className={stacked ? "flex flex-col items-start gap-1.5" : "inline-flex min-w-0 items-center gap-2"}>
      <span className={stacked ? undefined : "truncate"}>{reason.pattern}</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" aria-label={`${code}, Mastercard's description`}>
            <span className="text-sm tabular-nums">{code}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[400px]">
          {/* The code and its type head it, then Mastercard's description alone (owner, 2026-12-10). */}
          <PopoverHeader>
            <PopoverTitle>
              {code} · {reason.type}
            </PopoverTitle>
          </PopoverHeader>
          <p className="text-sm">{reasonDescription(code)}</p>
        </PopoverContent>
      </Popover>
    </span>
  )
}

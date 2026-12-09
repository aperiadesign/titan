import { Check } from "lucide-react"

import { Badge } from "aperia-ds5"
import { cn } from "@/lib/utils"
import { BAND_LEVEL, mcBand, type McBand, type WorkStatus } from "@/lib/data"
import type { CaseGroup } from "@/lib/cases"

export const BAND_COLOR: Record<McBand, string> = {
  "Very Low": "#16a34a",
  Low: "#65a30d",
  Medium: "#ca8a04",
  High: "#f97316",
  Critical: "#dc2626",
}

/** 5-bar level meter: active bars use the band color; remaining bars are neutral. */
export function McBandBars({ band }: { band: McBand }) {
  const level = BAND_LEVEL[band]
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="shrink-0">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={i * 2}
          y={8 - i * 2}
          width="1.2"
          height={2 + i * 2}
          rx="0.4"
          fill={i < level ? BAND_COLOR[band] : "#d4d4d8"}
        />
      ))}
    </svg>
  )
}

/** MC Score band label (Score Bands v1.0), built on the outline badge. */
export function McBandBadge({ score, className }: { score: number; className?: string }) {
  const band = mcBand(score)
  return (
    <Badge variant="outline" className={cn("gap-1 rounded-full font-medium", className)}>
      <McBandBars band={band} />
      {band}
    </Badge>
  )
}

export const STATUS_LABEL: Record<WorkStatus, string> = { unworked: "Unworked", wip: "WIP", worked: "Worked" }

/** A work status's icon: Worked's check. WIP has none of its own: its badge shows a lock only when someone else holds it
 *  (WorkStatusBadge), so a lock stands out. */
export function StatusIcon({ status, className }: { status: WorkStatus; className?: string }) {
  if (status === "worked") return <Check className={className} />
  return null
}

/**
 * What a status means, the one thing that sets its color (titan.css): every status in Titan maps to one of these, so a
 * color means the same on a work status, a case's status and a queue's.
 */
export type StatusMeaning = "attention" | "progress" | "paused" | "settled"

/** Each meaning's badge: a solid fill. Progress is a bright amber with dark text, so work in progress stands out. */
export const MEANING_BADGE: Record<StatusMeaning, string> = {
  attention: "bg-status-attention text-white",
  progress: "bg-amber-300 text-amber-950",
  paused: "bg-status-paused text-white",
  settled: "bg-status-settled text-white",
}

/** Each meaning's banner, for an Alert about a record in that state, such as a merchant someone else has locked. */
export const MEANING_ALERT: Partial<Record<StatusMeaning, string>> = {
  progress: "border-amber-300 bg-amber-50 dark:border-amber-300/40 dark:bg-amber-950 *:[svg]:text-status-progress",
}

/** Each work status's meaning: Unworked needs someone, WIP is being worked, Worked is done. */
export const WORK_MEANING: Record<WorkStatus, StatusMeaning> = { unworked: "attention", wip: "progress", worked: "settled" }

/** Each work status's badge classes, with room for its icon. */
export const STATUS_BADGE: Record<WorkStatus, string> = {
  unworked: `gap-1 ${MEANING_BADGE[WORK_MEANING.unworked]}`,
  wip: `gap-1 ${MEANING_BADGE[WORK_MEANING.wip]}`,
  worked: `gap-1 ${MEANING_BADGE[WORK_MEANING.worked]}`,
}

/** A work status that cannot change here, such as a VisionWeb queue's alert, worked in VisionWeb. Its Disposition and
 * Assignee show in columns of their own. */
export function StatusBadge({ status }: { status: WorkStatus }) {
  return (
    <Badge className={STATUS_BADGE[status]}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </Badge>
  )
}

/**
 * Whether a merchant tripped a parameter's check: Violated, the destructive badge (Status: a red state is the
 * destructive badge), as tripping it is what alerts; Not Violated, an outline badge. Never a green check, which would
 * read as all clear.
 */
export function ResultBadge({ violated }: { violated: boolean }) {
  return violated ? <Badge variant="destructive">Violated</Badge> : <Badge variant="outline">Not Violated</Badge>
}

export function CountBadge({ count, active }: { count: number; active?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-medium tabular-nums",
        active ? "bg-primary text-primary-foreground" : "bg-card text-foreground shadow-sm ring-[0.5px] ring-border"
      )}
    >
      {count}
    </span>
  )
}

/** Each case status group's meaning: a Reopened case needs someone again, an Open one is being investigated, On Hold
 * waits on management, Closed is done. */
export const CASE_MEANING: Record<CaseGroup, StatusMeaning> = {
  Reopened: "attention",
  Open: "progress",
  "On Hold": "paused",
  Closed: "settled",
}

export const CASE_BADGE: Record<CaseGroup, string> = {
  Reopened: MEANING_BADGE[CASE_MEANING.Reopened],
  Open: MEANING_BADGE[CASE_MEANING.Open],
  "On Hold": MEANING_BADGE[CASE_MEANING["On Hold"]],
  Closed: MEANING_BADGE[CASE_MEANING.Closed],
}

/** A setting that is on, such as an Active queue or a parameter in use: settled, as a done status is. */
export const ON_BADGE = `rounded-full ${MEANING_BADGE.settled}`

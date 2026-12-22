import { Progress } from "aperia-ds5"
import { money } from "aperia-ds5/format"
import { cn } from "@/lib/utils"
import type { summarize } from "@/lib/use-rows"

type Summary = ReturnType<typeof summarize>

// Each figure draws its divider on its left edge. The row starts 1px outside its clipped box, so the first figure of
// each line shows no divider when the figures wrap.
const CELL = "flex min-w-0 border-l px-4 @min-page-sm:flex-row @min-page-sm:items-center"

/**
 * The queue's figures in one slim bar, not a row of tiles (owner, 2026-12-18): tiles take room from the grid, and the
 * grid matters more. It shows how much of the queue is worked, as a progress bar and "3 of 8 worked · 38%", then the
 * facts the tabs do not count. Unworked, WIP and Worked are the tabs' counts, so they are not repeated here. A VisionWeb
 * queue leaves out With VW and Without VW: every merchant in it has VisionWeb alerts. Amounts go through ds5's money(),
 * and a negative one, in parentheses, is in the destructive color. In a narrow page column the figures are two to a row,
 * at equal widths.
 */
export function QueueSummary({ s, workable = true }: { s: Summary; workable?: boolean }) {
  const net = money(s.netAmount)
  const facts: [string, string][] = [
    ...(workable
      ? ([
          ["With VW", String(s.withVw)],
          ["Without VW", String(s.withoutVw)],
        ] as [string, string][])
      : []),
    ["Today's Net Amount", net],
  ]
  return (
    <section className="surface py-3 text-sm @min-page-sm:w-fit @min-page-sm:max-w-full @min-page-sm:py-2" aria-label="Detection queue summary">
      <div className="overflow-hidden">
        <div className="-ml-px grid grid-cols-2 gap-y-3 @min-page-sm:flex @min-page-sm:flex-wrap @min-page-sm:items-center @min-page-sm:gap-y-2">
          <div className={cn(CELL, "flex-col-reverse justify-end gap-2 @min-page-sm:justify-start @min-page-sm:gap-3")}>
            <Progress value={s.pctWorked} className="w-full @min-page-sm:w-40" aria-label="Worked" />
            <span>
              <span className="font-medium tabular-nums">
                {s.worked} of {s.total}
              </span>{" "}
              worked · {s.pctWorked}%
            </span>
          </div>
          <dl className="contents">
            {facts.map(([label, value]) => (
              <div key={label} className={cn(CELL, "flex-col @min-page-sm:gap-1.5")}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className={cn("font-medium tabular-nums", value.startsWith("(") && "text-destructive")}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

import { Progress } from "aperia-ds5"
import { money } from "aperia-ds5/format"
import { cn } from "@/lib/utils"
import type { summarize } from "@/lib/use-rows"

type Summary = ReturnType<typeof summarize>

/**
 * The queue's figures in one line, not a row of tiles (owner, 2026-12-18): how much of the queue is worked, as a bar
 * and "3 of 8 worked · 38%", then the facts the tabs do not count. Unworked, WIP and Worked are the tabs' counts, so
 * they are not repeated here. A VisionWeb queue leaves out With VW and Without VW: every merchant in it has VisionWeb
 * alerts. Amounts go through ds5's money(), and a negative one, in parentheses, is in the destructive color.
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
    <section className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm" aria-label="Detection queue summary">
      <div className="flex items-center gap-3">
        <Progress value={s.pctWorked} className="w-40" aria-label="Worked" />
        <span>
          <span className="font-medium tabular-nums">
            {s.worked} of {s.total}
          </span>{" "}
          worked · {s.pctWorked}%
        </span>
      </div>
      <dl className="contents">
        {facts.map(([label, value]) => (
          <div key={label} className="inline-flex items-center gap-1.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn("font-medium tabular-nums", value.startsWith("(") && "text-destructive")}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

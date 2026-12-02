import { StatTile } from "@/components/recipes/stat-tile"
import { money } from "aperia-ds5/format"
import type { summarize } from "@/lib/use-rows"

type Summary = ReturnType<typeof summarize>

/**
 * The queue's figures, each an aperia-ds5 stat tile (recipes/stat-tile.tsx, copied as written, from aperia-ds5
 * feat/v0.4 49bc936). Amounts go through ds5's money(), which writes a negative one in parentheses for the tile to color. A VisionWeb queue
 * leaves out With VW and Without VW: every merchant in it has VisionWeb alerts.
 */
export function QueueSummary({ s, workable = true }: { s: Summary; workable?: boolean }) {
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Queue summary">
      <StatTile label="Alerted Merchants" value={s.total} />
      {workable && <StatTile label="With VW" value={s.withVw} />}
      {workable && <StatTile label="Without VW" value={s.withoutVw} />}
      <StatTile label="Unworked" value={s.unworked} />
      <StatTile label="WIP" value={s.wip} />
      <StatTile label="Worked" value={s.worked} />
      <StatTile label="% Worked" value={`${s.pctWorked}%`} />
      <StatTile label="Today's Net Amount" value={money(s.netAmount)} />
    </section>
  )
}

import { Card, CardContent, CardDescription, CardHeader } from "aperia-ds5"
import type { summarize } from "@/lib/use-rows"
import { Amount } from "./numbers"

type Summary = ReturnType<typeof summarize>

/** One figure on a small ds5 card: what it counts in the description style, the number below. */
function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent className="text-2xl font-semibold tabular-nums">{value}</CardContent>
    </Card>
  )
}

export function QueueSummary({ s }: { s: Summary }) {
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Queue summary">
      <StatCard label="Alerted Merchants" value={s.total} />
      <StatCard label="With VW" value={s.withVw} />
      <StatCard label="Without VW" value={s.withoutVw} />
      <StatCard label="Unworked" value={s.unworked} />
      <StatCard label="WIP" value={s.wip} />
      <StatCard label="Worked" value={s.worked} />
      <StatCard label="% Worked" value={`${s.pctWorked}%`} />
      <StatCard label="Today's Net Amount" value={<Amount value={s.netAmount} />} />
    </section>
  )
}

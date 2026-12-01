"use client"

import * as React from "react"
import { ChartLine, Table2 } from "lucide-react"

import { Card, CardAction, CardContent, CardHeader, CardTitle } from "aperia-ds5"
import {
  CHART_MARGIN,
  ChartContainer,
  ChartGrid,
  ChartLegend,
  ChartLegendContent,
  ChartTip,
  Line,
  LineChart,
  ReferenceArea,
  XAxis,
  YAxis,
  chartAxisProps,
  type ChartConfig,
} from "aperia-ds5/chart"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "aperia-ds5"
import { ToggleGroup, ToggleGroupItem } from "aperia-ds5"
import type { SortField } from "aperia-ds5/list"
import { lastAlertedFor, type Merchant } from "@/lib/data"
import { useHeadingSort } from "./heading-sort"
import { McBandBadge } from "./badges"
import { McLogo } from "./mc-logo"
import { Signed } from "./numbers"

const chartConfig = {
  lowest: { label: "Lowest", color: "var(--chart-1)" },
  average: { label: "Average", color: "var(--chart-2)" },
  highest: { label: "Highest", color: "var(--chart-3)" },
} satisfies ChartConfig

/** "Prior 30 Days" as the chart's short period label. */
const SHORT: Record<string, string> = {
  "Trailing 24 Hours": "24H",
  "Prior 7 Days": "7D",
  "Prior 30 Days": "30D",
  "Prior 60 Days": "60D",
  "Prior 90 Days": "90D",
}

/** The MC bands the chart shades behind its lines (Score Bands v1.0). */
const BANDS = [
  { label: "High", from: 600, to: 800 },
  { label: "Critical", from: 800, to: 999 },
]

/** The merchant's MC score now, against its usual level, and its lowest, average and highest score by period. */
export function McScoreCard({ merchant }: { merchant: Merchant }) {
  const [mode, setMode] = React.useState<"chart" | "grid">("chart")
  // Oldest period on the left, the latest (24H) on the right, so time reads left to right in the chart and the grid.
  const data = [...merchant.scoreStats].reverse().map((s) => ({ period: SHORT[s.label] ?? s.label, ...s.stats }))
  const prior30 = merchant.scoreStats.find((s) => s.label === "Prior 30 Days")?.stats.average
  // The plot starts at the band below its lowest point, so the lines and the bands they sit in read clearly.
  const floor = Math.max(0, Math.floor((Math.min(...data.map((d) => d.lowest)) - 50) / 200) * 200)

  const measures = React.useMemo(
    () => (["average", "highest", "lowest"] as const).map((k) => ({ key: k, label: chartConfig[k].label, values: data.map((d) => d[k]) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- data is derived from the merchant
    [merchant]
  )
  const fields = React.useMemo<SortField<(typeof measures)[number]>[]>(
    () => [
      { value: "measure", label: "Measure", read: (m) => m.label },
      ...data.map((d, i) => ({ value: d.period, label: d.period, starts: "desc" as const, read: (m: (typeof measures)[number]) => m.values[i] })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- data is derived from the merchant
    [merchant]
  )
  const { sorted, head } = useHeadingSort(measures, fields)

  return (
    <Card>
      <CardHeader>
        <CardTitle>MC Score</CardTitle>
        <CardAction>
          <ToggleGroup type="single" value={mode} onValueChange={(v) => setMode(v as "chart" | "grid")} required aria-label="Show as">
            <ToggleGroupItem value="chart">
              <ChartLine /> Chart
            </ToggleGroupItem>
            <ToggleGroupItem value="grid">
              <Table2 /> Grid
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <McLogo className="h-5" />
            <span className="text-3xl font-bold tabular-nums">{merchant.mcScore}</span>
            <span className="text-muted-foreground -ml-2 self-end pb-1 text-sm">/999</span>
            <McBandBadge score={merchant.mcScore} />
          </div>
          <div className="text-muted-foreground text-sm">
            As of {lastAlertedFor(merchant.mid)}
            {prior30 !== undefined && (
              <>
                {" · "}
                <Signed value={merchant.mcScore - prior30} /> vs. prior 30-day average ({prior30})
              </>
            )}
          </div>
        </div>

        {mode === "chart" && (
          <ChartContainer config={chartConfig} className="h-60 w-full">
            <LineChart data={data} margin={CHART_MARGIN}>
              {BANDS.filter((b) => b.to > floor).map((b) => (
                <ReferenceArea
                  key={b.label}
                  y1={Math.max(b.from, floor)}
                  y2={b.to}
                  fill="var(--muted)"
                  fillOpacity={b.label === "Critical" ? 1 : 0.5}
                  stroke="none"
                  label={{ value: b.label, position: "insideTopLeft", className: "fill-muted-foreground", fontSize: 11 }}
                />
              ))}
              <ChartGrid />
              <XAxis dataKey="period" {...chartAxisProps()} />
              {/* Scores run 0–999 (Score Bands v1.0), so the axis tops out at 999. */}
              <YAxis domain={[floor, 999]} ticks={[...Array.from({ length: (800 - floor) / 200 + 1 }, (_, i) => floor + i * 200), 999]} {...chartAxisProps()} />
              <ChartTip />
              <ChartLegend content={<ChartLegendContent />} itemSorter={(item) => ["lowest", "average", "highest"].indexOf(String(item.dataKey))} />
              {(["lowest", "average", "highest"] as const).map((k) => (
                <Line key={k} type="monotone" dataKey={k} stroke={`var(--color-${k})`} strokeWidth={2} dot={false} />
              ))}
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
      {/* The grid is a table straight in the card, so it runs to the card's edges. */}
      {mode === "grid" && (
        <Table>
          <TableHeader>
            <TableRow>
              {head("measure")}
              {data.map((d) => (
                <React.Fragment key={d.period}>{head(d.period, "text-right")}</React.Fragment>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((m) => (
              <TableRow key={m.key}>
                <TableCell>{m.label}</TableCell>
                {m.values.map((v, i) => (
                  <TableCell key={data[i].period} className="text-right tabular-nums">
                    {v}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}

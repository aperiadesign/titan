"use client"

import * as React from "react"
import { ChartLine, Minus, Table2, TrendingDown, TrendingUp } from "lucide-react"
import { ReasonPattern } from "./reason-code"

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "aperia-ds5"
import {
  CHART_MARGIN,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTip,
  Area,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  YAxis,
  chartAxisProps,
  type ChartConfig,
} from "aperia-ds5/chart"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "aperia-ds5"
import { ToggleGroup, ToggleGroupItem } from "aperia-ds5"
import type { SortField } from "aperia-ds5/list"
import { lastAlertedFor, latestReasonCode, mcBand, type Merchant } from "@/lib/data"
import { cn } from "@/lib/utils"
import { useHeadingSort } from "./heading-sort"
import { BAND_COLOR, McBandBars } from "./badges"
import { McLogo } from "./mc-logo"

/** The X axis's line: the plot's bottom line, run on past the plot's end under the risk zones' names. */
function Baseline(props: { x1?: number; x2?: number; y1?: number }) {
  const { x1 = 0, x2 = 0, y1 = 0 } = props
  return <line x1={x1} x2={x2 + PLOT_MARGIN.right} y1={y1} y2={y1} stroke="var(--border)" />
}

/** The plot ends short of the card's edge, so each risk zone's name sits past its dashed line's end, on the same line. */
const PLOT_MARGIN = { ...CHART_MARGIN, right: 56 }

/** Under the pointer, the band's top and bottom (Highest, Lowest) each get a small hollow dot, so the three values the
 * tooltip lists sit where they are, apart from the average's larger, filled dot. */
const EDGE_DOT = { r: 3.5, fill: "var(--background)", stroke: "var(--chart-1)", strokeWidth: 1.5 }

/** The band's color: the score's hue, light. */
const RANGE_COLOR = "color-mix(in oklch, var(--chart-1) 30%, var(--background))"

/** One hue for the score: the average its line, lowest to highest the band around it. */
const chartConfig = {
  average: { label: "Average", color: "var(--chart-1)" },
  range: { label: "Lowest to Highest", color: RANGE_COLOR },
  lowest: { label: "Lowest", color: RANGE_COLOR },
  highest: { label: "Highest", color: RANGE_COLOR },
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
  { label: "High", from: 600, to: 800, color: BAND_COLOR.High },
  { label: "Critical", from: 800, to: 999, color: BAND_COLOR.Critical },
] as const

/** The merchant's MC score now, against its usual level, and its lowest, average and highest score by period. */
export function McScoreCard({ merchant }: { merchant: Merchant }) {
  const [mode, setMode] = React.useState<"chart" | "grid">("chart")
  // Oldest period on the left, the latest (24H) on the right, so time reads left to right in the chart and the grid.
  const data = [...merchant.scoreStats].reverse().map((s) => ({ period: SHORT[s.label] ?? s.label, ...s.stats }))
  const averageOf = (label: string) => merchant.scoreStats.find((s) => s.label === label)?.stats.average
  // How the score moved: against its 7-day and 30-day averages, nearer first.
  const moves = [
    { label: "7-day average", base: averageOf("Prior 7 Days") },
    { label: "30-day average", base: averageOf("Prior 30 Days") },
  ].flatMap((m) => (m.base === undefined ? [] : [{ label: m.label, change: merchant.mcScore - m.base }]))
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
      ...data.map((d, i) => ({ value: d.period, label: d.period, read: (m: (typeof measures)[number]) => m.values[i] })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- data is derived from the merchant
    [merchant]
  )
  // A three-row grid: its headings sort it, with no Sort button; their ⇅ shows on hover, as on every grid.
  const { sorted, head } = useHeadingSort(measures, fields)

  return (
    <Card>
      {/* The title carries the Mastercard mark once; when the score was read is the card's description. */}
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <McLogo />
          MC Score
        </CardTitle>
        <CardDescription>Updated {lastAlertedFor(merchant.mid)}</CardDescription>
        <CardAction>
          {/* Chart or Grid lays out the whole card's body, so it sits at the end of the card's title row, the row that heads
              it. Alone there, with no other control beside it, it is outlined and joined, one control of one choice
              (ds5 Toggle Group: outline for a group that stands alone, spacing 0 for one choice; owner, 2026-12-07). */}
          <ToggleGroup variant="outline" spacing={0} type="single" value={mode} onValueChange={(v) => setMode(v as "chart" | "grid")} required aria-label="Show as">
            <ToggleGroupItem value="chart">
              <ChartLine /> Chart
            </ToggleGroupItem>
            <ToggleGroupItem value="grid">
              <Table2 /> Grid
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      {/* The summary in a narrow column beside the chart, with a divider between: the summary is a few short lines and
          the chart is wide and low, so side by side neither leaves empty space. A narrow card stacks them. */}
      <CardContent className="@container">
        <div className="flex flex-col gap-4 @xl:flex-row @xl:items-start @xl:gap-6">
        {/* The score, then what it means in small text, one fact a line: its band (bars and name), and how it moved,
            nearer first (each change in the body color, a fall in the destructive color, what it is measured against
            muted). */}
        <div className="flex shrink-0 flex-col gap-3">
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold tabular-nums">{merchant.mcScore}</span>
            <span className="text-muted-foreground text-sm">/999</span>
          </div>
          <div className="text-muted-foreground flex flex-col gap-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              {/* The bars sit in a box as wide as the arrows below, so the three lines' text starts at one edge. */}
              <span className="inline-flex w-3.5 shrink-0 justify-center">
                <McBandBars band={mcBand(merchant.mcScore)} />
              </span>
              {/* The band in plain words: Mastercard's score ranges, Very Low to Critical, are risk levels. */}
              <span>
                <span className="text-foreground">{mcBand(merchant.mcScore)}</span> risk
              </span>
            </span>
            {/* A higher MC Score is riskier, so a rise is the warning: its arrow and amount in the destructive color. The
                words say which way it went, so the meaning never rests on color alone. */}
            {moves.map((m) => {
              const up = m.change > 0
              const Arrow = up ? TrendingUp : m.change < 0 ? TrendingDown : Minus
              return (
                <span key={m.label} className="inline-flex items-center gap-1.5">
                  <Arrow className={cn("size-3.5 shrink-0", up && "text-destructive")} aria-hidden />
                  <span>
                    <span className={cn("tabular-nums", up ? "text-destructive" : "text-foreground")}>
                      {m.change === 0 ? "Same as" : `${Math.abs(m.change)} ${up ? "higher" : "lower"}`}
                    </span>{" "}
                    {m.change === 0 ? "" : "than "}
                    {m.label}
                  </span>
                </span>
              )
            })}
          </div>
          {/* Why the score is what it is: Mastercard's reason code with it, as the grids read it (the pattern, then the
              code opening Mastercard's description). */}
          {/* The score column keeps its width: a long pattern wraps onto more lines, its code button under it. */}
          <div className="flex max-w-72 flex-col gap-1">
            <span className="text-muted-foreground text-xs">MC Reason Code</span>
            <ReasonPattern code={latestReasonCode(merchant)} stacked />
          </div>
        </div>

        <Separator orientation="vertical" className="hidden self-stretch @xl:block" />
        {/* Chart or Grid fill the same slot, at one height, so switching between them moves nothing else. The grid's
            cells are tighter than a full-width table's, so the five periods fit the slot beside the summary. */}
        <div className="h-60 min-w-0 @xl:flex-1">
          {mode === "chart" ? (
            <ChartContainer config={chartConfig} className="h-full w-full">
              {/* The risk zones in their colors, lightly, each from a dashed line at its lowest score; then the band from
                  each period's lowest to highest score, and the average over it, straight from period to period with a
                  dot at each, as the periods are summaries, not a daily series. No grid: the zones and the axis say
                  where a score sits. Lowest and Highest are drawn unseen, so the tooltip lists all three. */}
              <ComposedChart data={data.map((d) => ({ ...d, range: [d.lowest, d.highest] }))} margin={PLOT_MARGIN}>
                {BANDS.filter((b) => b.to > floor).map((b) => (
                  <ReferenceArea key={b.label} y1={Math.max(b.from, floor)} y2={b.to} fill={b.color} fillOpacity={0.07} stroke="none" />
                ))}
                {BANDS.filter((b) => b.from > floor).map((b) => (
                  <ReferenceLine
                    key={b.label}
                    y={b.from}
                    stroke={b.color}
                    strokeOpacity={0.6}
                    strokeDasharray="4 4"
                    label={{ value: b.label, position: "right", offset: 6, fill: b.color, fontSize: 11, fontWeight: 500 }}
                  />
                ))}
                <XAxis dataKey="period" {...chartAxisProps()} />
                {/* The X axis as a line, at the owner's call: a baseline the periods sit on, run past the plot under the risk
                    zones' names to the chart's right edge. ds5's Charts page draws no axis lines, so this one is Titan's own. */}
                <ReferenceLine y={floor} shape={Baseline} />
                {/* Now: a dim solid vertical line at the latest period, 24H, with the risk zones' names past it. Solid, as a
                    dashed line on this chart is a score threshold; with the baseline it frames the plot. */}
                <ReferenceLine x={data[data.length - 1].period} stroke="var(--border)" />
                {/* Scores run 0–999 (Score Bands v1.0), so the axis tops out at 999. Its labels are three digits, so it is
                    only as wide as they are, not Recharts' 60px. */}
                <YAxis domain={[floor, 999]} ticks={[...Array.from({ length: (800 - floor) / 200 + 1 }, (_, i) => floor + i * 200), 999]} {...chartAxisProps()} width={36} />
                <ChartTip />
                {/* The legend at the top left, over the plot: it starts where the plot does, past the score axis (36px). */}
                <ChartLegend verticalAlign="top" align="left" content={<ChartLegendContent verticalAlign="top" className="justify-start pl-9" />} />
                <Area dataKey="range" type="linear" fill="var(--color-range)" fillOpacity={0.6} stroke="none" activeDot={false} tooltipType="none" />
                <Line dataKey="highest" type="linear" stroke="var(--color-highest)" strokeOpacity={0} dot={false} activeDot={EDGE_DOT} legendType="none" />
                <Line
                  dataKey="average"
                  type="linear"
                  stroke="var(--color-average)"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "var(--background)", strokeWidth: 2 }}
                  activeDot={{ r: 5 }}
                />
                <Line dataKey="lowest" type="linear" stroke="var(--color-lowest)" strokeOpacity={0} dot={false} activeDot={EDGE_DOT} legendType="none" />
              </ComposedChart>
            </ChartContainer>
          ) : (
          <Table className="[&_td]:px-2 [&_th]:px-2">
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
        </div>
        </div>
      </CardContent>
    </Card>
  )
}

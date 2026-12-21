/**
 * A detection queue's trend (the doc's change requests, a nice to have): the Report Date's alerted merchant count against
 * the 7 days before it, so managers see at a glance on the Queues page when a queue runs unusually high or low. Titan sets
 * no threshold for "unusual": the change against the 7-day average lets managers judge (owner, 2026-12-21).
 */

/** The alerted merchant counts of the 7 days before the Report Date, the day before first (demo data). */
const PRIOR_COUNTS: Record<string, number[]> = {
  "mc-default-monitoring": [4, 3, 5, 4, 3, 4, 3],
  "mc-critical-band-watch": [3, 2, 4, 3, 3, 2, 3],
  "new-and-ramping": [5, 6, 4, 7, 5, 6, 5],
  "vw-volume-spike": [11, 9, 12, 10, 9, 11, 10],
  "vw-keyed-foreign": [4, 6, 5, 5, 4, 6, 5],
}

export interface QueueTrend {
  /** The 7-day average, to one decimal. */
  average: number
  /** The Report Date's count against the 7-day average, in whole percent: 116 for +116%. */
  change: number
  /** The 7 days before the Report Date, then the Report Date: oldest first. */
  days: { day: Date; count: number; isReportDate: boolean }[]
}

export function queueTrend(queueId: string, today: number, reportDate: Date): QueueTrend | null {
  const prior = PRIOR_COUNTS[queueId]
  if (!prior) return null
  const exact = prior.reduce((s, n) => s + n, 0) / prior.length
  const average = Math.round(exact * 10) / 10
  const change = exact === 0 ? 0 : Math.round(((today - exact) / exact) * 100)
  const before = prior.map((count, i) => {
    const day = new Date(reportDate)
    day.setDate(day.getDate() - (i + 1))
    return { day, count, isReportDate: false }
  })
  return { average, change, days: [...before.reverse(), { day: new Date(reportDate), count: today, isReportDate: true }] }
}

/** "+116%", "−51%", "0%": a true minus sign, as the app's other changes write it. */
export function formatChange(change: number) {
  if (change > 0) return `+${change}%`
  if (change < 0) return `−${Math.abs(change)}%`
  return "0%"
}

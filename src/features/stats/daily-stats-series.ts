import type { DailyStatsCounterKey } from '@/features/stats/daily-stats-counters'
import type { DailyStatsRow } from '@/features/stats/daily-stats-overview'

const TREND_BASELINE_DAYS = 7

export type DailyStatsTrendDirection = 'up' | 'down' | 'flat'

export interface DailyStatsTrend {
  direction: DailyStatsTrendDirection
  ratio: number
}

export interface DailyStatsPoint {
  date: string
  value: number | null
}

export function buildDailyStatsSeries(
  history: DailyStatsRow[],
  key: DailyStatsCounterKey,
): DailyStatsPoint[] {
  return history
    .map((row) => ({ date: row.date, value: row.stats === null ? null : row.stats[key] }))
    .reverse()
}

export function computeDailyStatsTrend(
  history: DailyStatsRow[],
  key: DailyStatsCounterKey,
): DailyStatsTrend | null {
  const [latest, ...previous] = history
  if (latest === undefined || latest.stats === null) return null

  const baselineValues = previous
    .slice(0, TREND_BASELINE_DAYS)
    .flatMap((row) => (row.stats === null ? [] : [row.stats[key]]))
  if (baselineValues.length === 0) return null

  const baselineAverage =
    baselineValues.reduce((total, value) => total + value, 0) / baselineValues.length
  if (baselineAverage === 0) return null

  const ratio = (latest.stats[key] - baselineAverage) / baselineAverage
  return { direction: toDirection(ratio), ratio: Math.abs(ratio) }
}

function toDirection(ratio: number): DailyStatsTrendDirection {
  if (ratio > 0) return 'up'
  if (ratio < 0) return 'down'
  return 'flat'
}

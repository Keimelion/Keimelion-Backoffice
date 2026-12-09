import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'

const MILLISECONDS_PER_DAY = 86_400_000
const ISO_DATE_LENGTH = 10
const YESTERDAY_OFFSET_DAYS = 1

export interface DailyStatsRow {
  id: string
  date: string
  stats: AdminDailyStatsParsed | null
}

export interface DailyStatsOverview {
  yesterday: DailyStatsRow
  history: DailyStatsRow[]
}

export function buildDailyStatsOverview(
  items: AdminDailyStatsParsed[],
  days: number,
  now: Date,
): DailyStatsOverview {
  const statsByDate = new Map(items.map((stats) => [stats.date, stats]))
  const startOfTodayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())

  function buildRow(daysAgo: number): DailyStatsRow {
    const date = toIsoDate(startOfTodayUtc - daysAgo * MILLISECONDS_PER_DAY)
    return { id: date, date, stats: statsByDate.get(date) ?? null }
  }

  return {
    yesterday: buildRow(YESTERDAY_OFFSET_DAYS),
    history: Array.from({ length: days }, (_, index) => buildRow(index + YESTERDAY_OFFSET_DAYS)),
  }
}

function toIsoDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, ISO_DATE_LENGTH)
}

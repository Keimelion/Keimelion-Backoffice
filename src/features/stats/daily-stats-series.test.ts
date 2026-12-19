import { describe, expect, it } from 'vitest'
import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import type { DailyStatsRow } from './daily-stats-overview'
import { buildDailyStatsSeries, computeDailyStatsTrend } from './daily-stats-series'

function buildRow(date: string, newUsers: number | null): DailyStatsRow {
  if (newUsers === null) return { id: date, date, stats: null }
  const stats: AdminDailyStatsParsed = {
    date,
    newUsers,
    itemsCreated: 0,
    reservationsCreated: 0,
    listsCreated: 0,
    listItemsAdded: 0,
    computedAt: new Date(`${date}T23:59:00.000Z`),
  }
  return { id: date, date, stats }
}

function buildHistory(values: (number | null)[]): DailyStatsRow[] {
  return values.map((value, index) => buildRow(`2026-12-${String(30 - index)}`, value))
}

describe('buildDailyStatsSeries', () => {
  it('orders the points oldest first and keeps missing days as null', () => {
    const series = buildDailyStatsSeries(buildHistory([5, null, 2]), 'newUsers')
    expect(series).toEqual([
      { date: '2026-12-28', value: 2 },
      { date: '2026-12-29', value: null },
      { date: '2026-12-30', value: 5 },
    ])
  })
})

describe('computeDailyStatsTrend', () => {
  it('compares the latest day with the average of the 7 days before', () => {
    const history = buildHistory([15, 10, 10, 10, 10, 10, 10, 10, 1000])
    expect(computeDailyStatsTrend(history, 'newUsers')).toEqual({ direction: 'up', ratio: 0.5 })
  })

  it('reports a decrease as a positive ratio with a down direction', () => {
    const history = buildHistory([5, 10, 10])
    expect(computeDailyStatsTrend(history, 'newUsers')).toEqual({ direction: 'down', ratio: 0.5 })
  })

  it('reports flat when the latest day equals the baseline', () => {
    expect(computeDailyStatsTrend(buildHistory([4, 4]), 'newUsers')?.direction).toBe('flat')
  })

  it('ignores missing days in the baseline instead of counting them as zero', () => {
    const history = buildHistory([20, null, 10, null])
    expect(computeDailyStatsTrend(history, 'newUsers')).toEqual({ direction: 'up', ratio: 1 })
  })

  it('returns null when the latest day is missing', () => {
    expect(computeDailyStatsTrend(buildHistory([null, 10]), 'newUsers')).toBeNull()
  })

  it('returns null without a baseline or with a zero baseline', () => {
    expect(computeDailyStatsTrend(buildHistory([10, null, null]), 'newUsers')).toBeNull()
    expect(computeDailyStatsTrend(buildHistory([10, 0, 0]), 'newUsers')).toBeNull()
  })
})

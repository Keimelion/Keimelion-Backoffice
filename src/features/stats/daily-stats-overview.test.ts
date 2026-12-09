import { describe, expect, it } from 'vitest'
import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import { buildDailyStatsOverview } from './daily-stats-overview'

function buildStats(date: string): AdminDailyStatsParsed {
  return {
    date,
    newUsers: 1,
    itemsCreated: 2,
    reservationsCreated: 3,
    listsCreated: 4,
    listItemsAdded: 5,
    computedAt: new Date(`${date}T23:59:00.000Z`),
  }
}

const NOW = new Date('2026-12-09T10:00:00.000Z')

describe('buildDailyStatsOverview', () => {
  it('lists the requested number of UTC days before today, most recent first', () => {
    const { history } = buildDailyStatsOverview([], 3, NOW)
    expect(history.map((row) => row.date)).toEqual(['2026-12-08', '2026-12-07', '2026-12-06'])
  })

  it('attaches stored rows to their day and leaves missing days as null', () => {
    const stored = buildStats('2026-12-08')
    const { history } = buildDailyStatsOverview([stored, buildStats('2026-12-06')], 3, NOW)
    expect(history[0]?.stats).toBe(stored)
    expect(history[1]?.stats).toBeNull()
    expect(history[2]?.stats?.date).toBe('2026-12-06')
  })

  it('exposes yesterday as its own row, null when not computed yet', () => {
    expect(buildDailyStatsOverview([buildStats('2026-12-07')], 30, NOW).yesterday).toEqual({
      id: '2026-12-08',
      date: '2026-12-08',
      stats: null,
    })
  })

  it('resolves yesterday from the UTC day, not the local day', () => {
    const lateEveningInNewYork = new Date('2026-12-09T23:30:00.000-05:00')
    expect(buildDailyStatsOverview([], 1, lateEveningInNewYork).yesterday.date).toBe('2026-12-09')
  })

  it('crosses month and year boundaries', () => {
    const { history } = buildDailyStatsOverview([], 2, new Date('2027-01-01T00:00:00.000Z'))
    expect(history.map((row) => row.date)).toEqual(['2026-12-31', '2026-12-30'])
  })
})

import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryClientWrapper } from '@/test/test-utils'
import { useAdminDailyStats } from './use-admin-daily-stats'

vi.mock('@/data-access/stats/stats.api', () => ({
  STATS_QUERY_KEY: ['stats'] as const,
  fetchAdminDailyStats: vi.fn(),
}))

import { fetchAdminDailyStats } from '@/data-access/stats/stats.api'

const DAYS = 30

const MOCK_DAILY_STATS = {
  date: '2026-12-08',
  newUsers: 4,
  itemsCreated: 12,
  reservationsCreated: 3,
  listsCreated: 2,
  listItemsAdded: 9,
  computedAt: new Date('2026-12-09T00:05:00.000Z'),
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useAdminDailyStats', () => {
  it('fetches the requested window and returns the daily rows', async () => {
    vi.mocked(fetchAdminDailyStats).mockResolvedValue([MOCK_DAILY_STATS])
    const { result } = renderHook(() => useAdminDailyStats(DAYS), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(fetchAdminDailyStats).toHaveBeenCalledWith(DAYS)
    expect(result.current.data).toEqual([MOCK_DAILY_STATS])
  })

  it('exposes isError when the stats endpoint fails', async () => {
    vi.mocked(fetchAdminDailyStats).mockRejectedValue(new Error('Network error'))
    const { result } = renderHook(() => useAdminDailyStats(DAYS), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })
  })
})

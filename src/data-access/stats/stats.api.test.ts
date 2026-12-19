import { beforeEach, describe, expect, it } from 'vitest'
import { createApiMock, type ApiMock } from '@/test/api-mock'
import { HttpStatus } from '@keimelion/sdk/enums'
import { fetchAdminDailyStats } from './stats.api'

const MOCK_DAILY_STATS = {
  date: '2026-12-08',
  newUsers: 4,
  itemsCreated: 12,
  reservationsCreated: 3,
  listsCreated: 2,
  listItemsAdded: 9,
  computedAt: '2026-12-09T00:05:00.000Z',
}

describe('fetchAdminDailyStats', () => {
  let mock: ApiMock

  beforeEach(() => {
    mock = createApiMock()
  })

  it('sends the days window and returns the decoded daily rows', async () => {
    mock.onGet('/admin/stats').reply((config) => {
      expect(config.params).toEqual({ days: '30' })
      return [HttpStatus.OK, { items: [MOCK_DAILY_STATS] }]
    })

    const items = await fetchAdminDailyStats(30)

    expect(items).toEqual([
      { ...MOCK_DAILY_STATS, computedAt: new Date('2026-12-09T00:05:00.000Z') },
    ])
  })
})

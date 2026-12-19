import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UserRoles } from '@keimelion/sdk/enums'
import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import { renderWithQueryClient } from '@/test/test-utils'
import { DailyStatsOverview } from './daily-stats-overview'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('@/features/auth/hooks/use-current-user-role', () => ({
  useCurrentUserRole: vi.fn(),
}))

vi.mock('@/features/stats/hooks/use-admin-daily-stats', () => ({
  useAdminDailyStats: vi.fn(),
}))

import { useCurrentUserRole } from '@/features/auth/hooks/use-current-user-role'
import { useAdminDailyStats } from '@/features/stats/hooks/use-admin-daily-stats'

type UseAdminDailyStatsReturn = ReturnType<typeof useAdminDailyStats>

const NOW = new Date('2026-12-09T10:00:00.000Z')
const DAYS_IN_TABLE = 30
const HEADER_ROW_COUNT = 1
const MISSING_VALUE = '—'
const COUNTER_COUNT = 5

const YESTERDAY_STATS: AdminDailyStatsParsed = {
  date: '2026-12-08',
  newUsers: 4,
  itemsCreated: 1250,
  reservationsCreated: 3,
  listsCreated: 2,
  listItemsAdded: 9,
  computedAt: new Date('2026-12-09T00:05:00.000Z'),
}

const OLDER_STATS: AdminDailyStatsParsed = {
  ...YESTERDAY_STATS,
  date: '2026-12-06',
  newUsers: 7,
  computedAt: new Date('2026-12-07T00:05:00.000Z'),
}

function mockStatsResult(overrides: Partial<UseAdminDailyStatsReturn>): ReturnType<typeof vi.fn> {
  const refetch = vi.fn()
  vi.mocked(useAdminDailyStats).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    error: null,
    refetch,
    ...overrides,
  } as unknown as UseAdminDailyStatsReturn)
  return refetch
}

function getKpiCard(label: string): HTMLElement {
  const section = screen.getByRole('heading', { name: /^Yesterday/ }).closest('section')
  if (section === null) throw new Error('KPI section not found')
  const labelElement = within(section).getByText(label)
  const card = labelElement.closest('.rounded-lg')
  if (!(card instanceof HTMLElement)) throw new Error(`Card for ${label} not found`)
  return card
}

function getHistoryRow(date: string): HTMLElement {
  const row = screen.getByRole('cell', { name: date }).closest('tr')
  if (row === null) throw new Error(`Row for ${date} not found`)
  return row
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.mocked(useCurrentUserRole).mockReturnValue(UserRoles.ADMIN)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('DailyStatsOverview', () => {
  it("shows yesterday's five counters as KPI cards", () => {
    mockStatsResult({ data: [YESTERDAY_STATS, OLDER_STATS], isSuccess: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByRole('heading', { name: 'Yesterday — 08/12/2026' })).toBeInTheDocument()
    expect(within(getKpiCard('New users')).getByText('4')).toBeInTheDocument()
    expect(within(getKpiCard('Items created')).getByText('1,250')).toBeInTheDocument()
    expect(within(getKpiCard('Gifts reserved')).getByText('3')).toBeInTheDocument()
    expect(within(getKpiCard('Lists created')).getByText('2')).toBeInTheDocument()
    expect(within(getKpiCard('Gifts added to a list')).getByText('9')).toBeInTheDocument()
    expect(screen.queryByText(/Not computed yet/)).not.toBeInTheDocument()
  })

  it('shows the trend of each counter against the 7 days before yesterday', () => {
    const baseline = { ...YESTERDAY_STATS, date: '2026-12-07', newUsers: 2, itemsCreated: 1250 }
    mockStatsResult({ data: [YESTERDAY_STATS, baseline], isSuccess: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(within(getKpiCard('New users')).getByText('+100% vs 7-day average')).toBeInTheDocument()
    expect(within(getKpiCard('Items created')).getByText('0% vs 7-day average')).toBeInTheDocument()
  })

  it('selects new users in the chart by default and switches counter on card click', async () => {
    const user = userEvent.setup()
    mockStatsResult({ data: [YESTERDAY_STATS, OLDER_STATS], isSuccess: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByRole('heading', { name: 'New users — last 30 days' })).toBeInTheDocument()
    expect(getKpiCard('New users')).toHaveAttribute('aria-pressed', 'true')

    await user.click(getKpiCard('Gifts reserved'))

    expect(
      screen.getByRole('heading', { name: 'Gifts reserved — last 30 days' }),
    ).toBeInTheDocument()
    expect(getKpiCard('Gifts reserved')).toHaveAttribute('aria-pressed', 'true')
    expect(getKpiCard('New users')).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows a not computed yet state instead of zeros when yesterday has no row', () => {
    mockStatsResult({ data: [OLDER_STATS], isSuccess: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByText(/Not computed yet/)).toBeInTheDocument()
    expect(within(getKpiCard('New users')).getByText(MISSING_VALUE)).toBeInTheDocument()
    expect(within(getKpiCard('New users')).queryByText('0')).not.toBeInTheDocument()
  })

  it('lists the last 30 UTC days, most recent first, with missing days shown as missing', () => {
    mockStatsResult({ data: [YESTERDAY_STATS, OLDER_STATS], isSuccess: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByRole('heading', { name: 'Last 30 days' })).toBeInTheDocument()
    const rows = screen.getAllByRole('row')
    expect(rows).toHaveLength(DAYS_IN_TABLE + HEADER_ROW_COUNT)
    const dates = rows.slice(HEADER_ROW_COUNT).map((row) => row.querySelector('td')?.textContent)
    expect(dates[0]).toBe('08/12/2026')
    expect(dates.at(-1)).toBe('09/11/2026')

    expect(within(getHistoryRow('06/12/2026')).getByText('7')).toBeInTheDocument()
    const missingRowCells = within(getHistoryRow('07/12/2026')).getAllByRole('cell')
    expect(missingRowCells.slice(1).map((cell) => cell.textContent)).toEqual(
      Array.from({ length: COUNTER_COUNT }, () => MISSING_VALUE),
    )
  })

  it('renders skeletons and no figures while loading', () => {
    mockStatsResult({ isPending: true, isLoading: true })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByRole('heading', { name: 'Yesterday — 08/12/2026' })).toBeInTheDocument()
    expect(screen.queryByText(/Not computed yet/)).not.toBeInTheDocument()
    expect(within(getKpiCard('New users')).queryByText(MISSING_VALUE)).not.toBeInTheDocument()
    expect(screen.queryByRole('cell', { name: '08/12/2026' })).not.toBeInTheDocument()
  })

  it('shows the error with a retry action when the stats request fails', async () => {
    const user = userEvent.setup()
    const refetch = mockStatsResult({ isError: true, error: new Error('Stats are unavailable') })
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByText('Stats are unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Yesterday/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows a forbidden state without fetching for a non-admin user', () => {
    vi.mocked(useCurrentUserRole).mockReturnValue(UserRoles.MODERATOR)
    renderWithQueryClient(<DailyStatsOverview />)

    expect(screen.getByText('Access restricted')).toBeInTheDocument()
    expect(useAdminDailyStats).not.toHaveBeenCalled()
  })
})

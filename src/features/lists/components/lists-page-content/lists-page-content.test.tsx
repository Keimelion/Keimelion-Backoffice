import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminListDetailParsed, PaginatedResponse } from '@keimelion/sdk/schemas'
import { TooltipProvider } from '@/components/ui/tooltip'
import { mockUseQueryResult, renderWithQueryClient } from '@/test/test-utils'

const replaceMock = vi.fn()
const useSearchParamsMock = vi.fn(() => new URLSearchParams())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => useSearchParamsMock(),
}))

vi.mock(import('@/features/lists/hooks/use-admin-lists'), async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useAdminLists: vi.fn() }
})

vi.mock('@/features/occasion-types/hooks/use-occasion-types', () => ({
  useOccasionTypes: () => ({ data: [], isLoading: false, isError: false }),
}))

vi.mock('@/features/auth/hooks/use-current-user-role', () => ({
  useCurrentUserRole: () => 'admin',
}))

import { useAdminLists } from '@/features/lists/hooks/use-admin-lists'
import { ListsPageContent } from './lists-page-content'

function buildList(overrides: Partial<AdminListDetailParsed> = {}): AdminListDetailParsed {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Birthday wishlist',
    slug: 'birthday-wishlist',
    description: null,
    visibility: 'public',
    occasionTypeId: null,
    eventDate: null,
    personalNote: null,
    isInspiration: false,
    coverImage: null,
    language: null,
    owner: null,
    tags: [],
    itemCount: 0,
    totalEstimatedPrice: null,
    displayCurrency: 'EUR',
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function mockLists(items: AdminListDetailParsed[]): void {
  vi.mocked(useAdminLists).mockReturnValue(
    mockUseQueryResult<PaginatedResponse<AdminListDetailParsed>>({
      data: { items, pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 } },
    }),
  )
}

function renderContent(): void {
  renderWithQueryClient(
    <TooltipProvider delayDuration={0}>
      <ListsPageContent />
    </TooltipProvider>,
  )
}

function firstDataRow(): HTMLElement {
  const row = screen.getAllByRole('row')[1]
  if (row === undefined) throw new Error('No data row rendered')
  return row
}

beforeEach(() => {
  vi.clearAllMocks()
  useSearchParamsMock.mockReturnValue(new URLSearchParams())
})

describe('ListsPageContent — inspiration badges', () => {
  it('shows a coloured Inspiration badge and the language of an inspiration list', () => {
    mockLists([buildList({ isInspiration: true, language: 'fr' })])
    renderContent()
    const row = within(firstDataRow())
    expect(row.getByText('Inspiration')).toHaveClass('bg-amber-500')
    expect(row.getByText('FR')).toBeInTheDocument()
  })

  it('shows no inspiration badge on a regular list', () => {
    mockLists([buildList({ language: 'en' })])
    renderContent()
    const row = within(firstDataRow())
    expect(row.queryByText('Inspiration')).not.toBeInTheDocument()
    expect(row.queryByText('EN')).not.toBeInTheDocument()
  })
})

describe('ListsPageContent — inspiration and language filters', () => {
  it('passes the inspiration and language filters kept in the URL to the lists query', () => {
    mockLists([])
    useSearchParamsMock.mockReturnValue(new URLSearchParams('isInspiration=true&language=en'))
    renderContent()
    expect(vi.mocked(useAdminLists)).toHaveBeenLastCalledWith(
      expect.objectContaining({ isInspiration: true, language: 'en' }),
      expect.anything(),
    )
    expect(screen.getByRole('button', { name: 'Inspiration' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it.each(['false', 'maybe'])('ignores isInspiration=%s from an old URL', (raw) => {
    mockLists([])
    useSearchParamsMock.mockReturnValue(new URLSearchParams(`isInspiration=${raw}`))
    renderContent()
    const lastFilters = vi.mocked(useAdminLists).mock.lastCall?.[0]
    expect(lastFilters).toBeDefined()
    expect(lastFilters?.isInspiration).toBeUndefined()
  })

  it('turns the inspiration filter on with the pill', async () => {
    mockLists([])
    renderContent()
    const pill = screen.getByRole('button', { name: 'Inspiration' })
    expect(pill).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(pill)
    expect(replaceMock).toHaveBeenLastCalledWith('?isInspiration=true', { scroll: false })
  })

  it('turns the inspiration filter off when the active pill is clicked again', async () => {
    mockLists([])
    useSearchParamsMock.mockReturnValue(new URLSearchParams('isInspiration=true'))
    renderContent()
    await userEvent.click(screen.getByRole('button', { name: 'Inspiration' }))
    expect(replaceMock).toHaveBeenLastCalledWith('?', { scroll: false })
  })

  it('offers the languages with their flag and native name', async () => {
    mockLists([])
    renderContent()
    await userEvent.click(screen.getByRole('combobox', { name: 'Language' }))
    expect(await screen.findByRole('option', { name: /Français/ })).toHaveTextContent('🇫🇷')
    await userEvent.click(screen.getByRole('option', { name: /English/ }))
    expect(replaceMock).toHaveBeenLastCalledWith('?language=en', { scroll: false })
  })
})

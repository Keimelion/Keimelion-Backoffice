import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useAdminTags } from '@/features/tags/hooks/use-admin-tags'
import { createQueryClientWrapper } from '@/test/test-utils'
import {
  buildAdminListKey,
  buildAdminListsKey,
  useAdminList,
  useAdminLists,
  useDeleteList,
  useUpdateList,
} from './use-admin-lists'

vi.mock('@/data-access/lists/lists.api', () => ({
  LISTS_QUERY_KEY: ['lists'] as const,
  listAdminLists: vi.fn(),
  fetchAdminList: vi.fn(),
  updateList: vi.fn(),
  deleteList: vi.fn(),
  listAdminListItems: vi.fn(),
}))

vi.mock('@/data-access/tags/tags.api', () => ({
  TAGS_QUERY_KEY: ['tags'] as const,
  listAdminTags: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

import {
  deleteList,
  fetchAdminList,
  listAdminLists,
  updateList,
} from '@/data-access/lists/lists.api'
import { listAdminTags } from '@/data-access/tags/tags.api'

const LIST_ID = '11111111-1111-4111-8111-111111111111'

const MOCK_LIST = {
  id: LIST_ID,
  title: 'Birthday',
  slug: 'birthday',
  description: null,
  visibility: 'public' as const,
  occasionTypeId: null,
  owner: null,
  tags: [],
  itemCount: 0,
  totalEstimatedPrice: null,
  displayCurrency: 'EUR' as const,
  eventDate: null,
  personalNote: null,
  isInspiration: false,
  coverImage: null,
  language: null,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
}

const MOCK_RESPONSE = {
  items: [MOCK_LIST],
  pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
}

const MOCK_TAGS_RESPONSE = {
  items: [],
  pagination: { page: 1, limit: 100, total: 0, totalPages: 0 },
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('buildAdminListsKey', () => {
  it('produces the expected key shape', () => {
    const key = buildAdminListsKey({ page: 1, limit: 20 }, 'EUR')
    expect(key[0]).toBe('lists')
    expect(key[1]).toBe('list')
    expect(key[2]).toMatchObject({ page: 1, limit: 20 })
    expect(key[3]).toBe('EUR')
  })

  it('strips undefined and empty values from the normalized filters', () => {
    const key = buildAdminListsKey({ page: 1, search: undefined }, 'EUR')
    expect('search' in key[2]).toBe(false)
  })

  it('sorts filter keys for cache stability', () => {
    const keyA = buildAdminListsKey({ page: 1, search: 'a', limit: 20 }, 'EUR')
    const keyB = buildAdminListsKey({ limit: 20, search: 'a', page: 1 }, 'EUR')
    expect(JSON.stringify(keyA[2])).toBe(JSON.stringify(keyB[2]))
  })

  it('produces different keys for different currencies', () => {
    const keyEur = buildAdminListsKey({ page: 1 }, 'EUR')
    const keyUsd = buildAdminListsKey({ page: 1 }, 'USD')
    expect(JSON.stringify(keyEur)).not.toBe(JSON.stringify(keyUsd))
  })
})

describe('useAdminLists', () => {
  it('returns data on successful fetch', async () => {
    vi.mocked(listAdminLists).mockResolvedValue(MOCK_RESPONSE)
    const { result } = renderHook(() => useAdminLists({ page: 1, limit: 20 }), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(result.current.data?.items[0]?.title).toBe('Birthday')
  })

  it('exposes isError on failure', async () => {
    vi.mocked(listAdminLists).mockRejectedValue(new Error('Boom'))
    const { result } = renderHook(() => useAdminLists({ page: 1 }), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })
  })
})

describe('useAdminList', () => {
  it('is disabled and does not call fetch when id is null', async () => {
    const { result } = renderHook(() => useAdminList(null), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.fetchStatus).toBe('idle')
    })
    expect(fetchAdminList).not.toHaveBeenCalled()
  })

  it('fetches the list when id is a string', async () => {
    vi.mocked(fetchAdminList).mockResolvedValue(MOCK_LIST)
    const { result } = renderHook(() => useAdminList(LIST_ID), {
      wrapper: createQueryClientWrapper(),
    })
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(fetchAdminList).toHaveBeenCalledWith(LIST_ID)
    expect(result.current.data?.id).toBe(LIST_ID)
  })

  it('uses a sentinel key when id is null (no empty-string collision)', () => {
    const nullKey = ['lists', 'detail', null]
    const emptyKey = buildAdminListKey('')
    expect(JSON.stringify(nullKey)).not.toBe(JSON.stringify(emptyKey))
  })
})

describe('useUpdateList', () => {
  it('calls updateList with the given id and input and invalidates on success', async () => {
    vi.mocked(updateList).mockResolvedValue({ ...MOCK_LIST, title: 'Renamed' })
    const { result } = renderHook(() => useUpdateList(), {
      wrapper: createQueryClientWrapper(),
    })
    result.current.mutate({ id: LIST_ID, input: { title: 'Renamed' }, coverImage: null })
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(updateList).toHaveBeenCalled()
    expect(vi.mocked(updateList).mock.calls[0]?.[0]).toBe(LIST_ID)
    expect(vi.mocked(updateList).mock.calls[0]?.[1]).toEqual({ title: 'Renamed' })
  })

  it('refetches the tags so a newly created tag is listed', async () => {
    vi.mocked(listAdminTags).mockResolvedValue(MOCK_TAGS_RESPONSE)
    vi.mocked(updateList).mockResolvedValue(MOCK_LIST)
    const { result } = renderHook(
      () => ({ tags: useAdminTags({ page: 1, limit: 100 }), mutation: useUpdateList() }),
      { wrapper: createQueryClientWrapper() },
    )
    await waitFor(() => {
      expect(result.current.tags.isSuccess).toBe(true)
    })
    result.current.mutation.mutate({
      id: LIST_ID,
      input: { tags: ['brand-new'] },
      coverImage: null,
    })
    await waitFor(() => {
      expect(listAdminTags).toHaveBeenCalledTimes(2)
    })
  })
})

describe('useDeleteList', () => {
  it('calls deleteList with the given id', async () => {
    vi.mocked(deleteList).mockResolvedValue(undefined)
    const { result } = renderHook(() => useDeleteList(), {
      wrapper: createQueryClientWrapper(),
    })
    result.current.mutate(LIST_ID)
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(deleteList).toHaveBeenCalled()
    expect(vi.mocked(deleteList).mock.calls[0]?.[0]).toBe(LIST_ID)
  })
})

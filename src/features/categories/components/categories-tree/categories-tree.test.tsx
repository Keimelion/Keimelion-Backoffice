import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import { HttpStatus } from '@keimelion/sdk/enums'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAdminCategories } from '@/features/categories/hooks/use-admin-categories'
import { createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { CategoriesTree } from './categories-tree'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const BOOKS_ID = '11111111-1111-4111-8111-111111111111'
const GAMES_ID = '22222222-2222-4222-8222-222222222222'
const MUSIC_ID = '33333333-3333-4333-8333-333333333333'
const NOVELS_ID = '44444444-4444-4444-8444-444444444444'

function makeCategory(id: string, name: string, parentId: string | null): Record<string, unknown> {
  return {
    id,
    parentId,
    translations: { en: name, fr: name },
    slug: name.toLowerCase(),
    depth: parentId === null ? 0 : 1,
    sortOrder: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  }
}

const BOOKS = makeCategory(BOOKS_ID, 'Books', null)
const GAMES = makeCategory(GAMES_ID, 'Games', null)
const MUSIC = makeCategory(MUSIC_ID, 'Music', null)
const NOVELS = makeCategory(NOVELS_ID, 'Novels', BOOKS_ID)

function TreeUnderTest(): React.JSX.Element {
  const { data, isLoading, error } = useAdminCategories()
  return (
    <CategoriesTree
      categories={data ?? []}
      isLoading={isLoading}
      error={error}
      revealParentId={null}
      onRevealed={vi.fn()}
      onRetry={vi.fn()}
      onCreate={vi.fn()}
      onAddChild={vi.fn()}
      onEditCategory={vi.fn()}
      onDeleteCategory={vi.fn()}
    />
  )
}

function readOrder(): string[] {
  return screen
    .getAllByRole('button', { name: /^Move .+ up$/ })
    .map((button) => (button.getAttribute('aria-label') ?? '').split(' ')[1] ?? '')
}

function renderTree(): void {
  renderWithQueryClient(
    <TooltipProvider>
      <TreeUnderTest />
    </TooltipProvider>,
  )
}

let mock: ApiMock

beforeEach(() => {
  vi.clearAllMocks()
  mock = createApiMock()
  mock.onGet('/admin/categories').reply(HttpStatus.OK, { items: [MUSIC, NOVELS, GAMES, BOOKS] })
})

describe('CategoriesTree reordering', () => {
  it('moves a category with its children and sends every sibling id', async () => {
    const user = userEvent.setup()
    mock.onPut('/admin/categories/order').reply(() => new Promise(() => undefined))
    renderTree()

    await user.click(await screen.findByRole('button', { name: 'Move Books down' }))

    await waitFor(() => {
      expect(readOrder()).toEqual(['Games', 'Books', 'Novels', 'Music'])
    })
    expect(JSON.parse(mock.history.put[0]?.data as string)).toEqual({
      parentId: null,
      categoryIds: [GAMES_ID, BOOKS_ID, MUSIC_ID],
    })
  })

  it('confirms the new order once it is saved', async () => {
    const user = userEvent.setup()
    mock.onPut('/admin/categories/order').reply(HttpStatus.NO_CONTENT)
    renderTree()

    await user.click(await screen.findByRole('button', { name: 'Move Books down' }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Order updated: "Books" moved.', expect.anything())
    })
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('disables the buttons that lead nowhere', async () => {
    renderTree()

    expect(await screen.findByRole('button', { name: 'Move Books up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Books down' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Move Music up' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Move Music down' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Novels up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Novels down' })).toBeDisabled()
  })

  it('does not allow reordering during a search', async () => {
    const user = userEvent.setup()
    renderTree()

    await user.type(await screen.findByRole('searchbox'), 'games')

    expect(screen.getByRole('button', { name: 'Move Games up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Games down' })).toBeDisabled()
  })

  it('restores the previous order and shows an error when the save fails', async () => {
    const user = userEvent.setup()
    mock
      .onPut('/admin/categories/order')
      .reply(HttpStatus.CONFLICT, { code: 'CATEGORIES_ORDER_MISMATCH', message: 'Mismatch' })
    renderTree()

    await user.click(await screen.findByRole('button', { name: 'Move Music up' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledOnce()
    })
    expect(readOrder()).toEqual(['Books', 'Novels', 'Games', 'Music'])
    expect(toast.success).not.toHaveBeenCalled()
  })
})

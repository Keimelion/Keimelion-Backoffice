import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import type { UserRole } from '@keimelion/sdk/enums'
import type { AdminListDetailParsed } from '@keimelion/sdk/schemas'
import { TooltipProvider } from '@/components/ui/tooltip'
import { buildAdminUser } from '@/features/users/users.test-fixtures'
import { apiErrorBody, createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { EditListDialog } from './edit-list-dialog'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/features/tags/hooks/use-admin-tags', () => ({
  useAdminTags: () => ({
    data: { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } },
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('@/features/occasion-types/hooks/use-occasion-types', () => ({
  useOccasionTypes: () => ({ data: [], isLoading: false, isError: false }),
}))

const LIST_ID = '11111111-1111-4111-8111-111111111111'
const PUBLISH_LABEL = 'Publish to inspiration'
const INSPIRATION_SECTION_NAME = 'Inspiration'
const PERSONAL_NOTE_LABEL = 'Personal note'
const SAVE_BUTTON_NAME = /save changes/i

function buildList(
  ownerRole: UserRole,
  overrides: Partial<AdminListDetailParsed> = {},
): AdminListDetailParsed {
  return {
    id: LIST_ID,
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
    owner: buildAdminUser({ role: ownerRole }),
    tags: [],
    itemCount: 2,
    totalEstimatedPrice: null,
    displayCurrency: 'EUR',
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function renderDialog(list: AdminListDetailParsed): void {
  renderWithQueryClient(
    <TooltipProvider delayDuration={0}>
      <EditListDialog open onOpenChange={vi.fn()} list={list} />
    </TooltipProvider>,
  )
}

function readPatchBody(): unknown {
  const request = mock.history.patch[0]
  if (request === undefined) return null
  return JSON.parse(request.data as string)
}

let mock: ApiMock

beforeEach(() => {
  mock = createApiMock()
})

afterEach(() => {
  mock.restore()
})

describe('EditListDialog — inspiration', () => {
  it('hides the inspiration box, toggle and language when the owner is not a creator', () => {
    renderDialog(buildList('user'))
    expect(screen.queryByRole('region', { name: INSPIRATION_SECTION_NAME })).not.toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: PUBLISH_LABEL })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Language' })).not.toBeInTheDocument()
    expect(screen.getByLabelText(PERSONAL_NOTE_LABEL)).toBeInTheDocument()
  })

  it('groups the toggle and the language in an inspiration box at the top for a creator', () => {
    renderDialog(buildList('creator'))
    const section = screen.getByRole('region', { name: INSPIRATION_SECTION_NAME })
    expect(within(section).getByRole('switch', { name: PUBLISH_LABEL })).toBeInTheDocument()
    expect(within(section).getByRole('combobox', { name: 'Language' })).toBeInTheDocument()
    expect(within(section).queryByLabelText(PERSONAL_NOTE_LABEL)).not.toBeInTheDocument()
    const titleInput = screen.getByDisplayValue('Birthday wishlist')
    expect(
      section.compareDocumentPosition(titleInput) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('publishes a creator list to inspiration', async () => {
    const list = buildList('creator')
    mock
      .onPatch(`/admin/lists/${LIST_ID}`)
      .reply(HttpStatus.OK, { list: { ...list, isInspiration: true } })
    renderDialog(list)

    await userEvent.click(screen.getByRole('switch', { name: PUBLISH_LABEL }))
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    await waitFor(() => {
      expect(readPatchBody()).toEqual({ isInspiration: true })
    })
    expect(readPatchBody()).not.toHaveProperty('language')
  })

  it.each([
    [
      ErrorCode.INSPIRATION_LIST_HAS_RESERVATIONS,
      HttpStatus.CONFLICT,
      'This list has reservations, so it cannot be published to inspiration.',
    ],
    [
      ErrorCode.INSPIRATION_CREATOR_ONLY,
      HttpStatus.UNPROCESSABLE_ENTITY,
      'Only a list owned by a creator can be published to inspiration.',
    ],
  ])('shows the %s refusal on the toggle', async (code, status, expectedMessage) => {
    mock.onPatch(`/admin/lists/${LIST_ID}`).reply(status, apiErrorBody(code, 'refused'))
    renderDialog(buildList('creator'))

    await userEvent.click(screen.getByRole('switch', { name: PUBLISH_LABEL }))
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    expect(await screen.findByText(expectedMessage)).toBeInTheDocument()
    expect(screen.queryByText('A list with this title already exists.')).not.toBeInTheDocument()
  })
})

describe('EditListDialog — personal note', () => {
  it('sends the edited personal note and counts its characters', async () => {
    const list = buildList('user')
    mock
      .onPatch(`/admin/lists/${LIST_ID}`)
      .reply(HttpStatus.OK, { list: { ...list, personalNote: 'Hello' } })
    renderDialog(list)

    expect(screen.getByText('0/240')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(PERSONAL_NOTE_LABEL), 'Hello')
    expect(screen.getByText('5/240')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    await waitFor(() => {
      expect(readPatchBody()).toEqual({ personalNote: 'Hello' })
    })
  })

  it('rejects a personal note longer than 240 characters', async () => {
    renderDialog(buildList('user'))
    const noteInput = screen.getByLabelText(PERSONAL_NOTE_LABEL)

    await userEvent.click(noteInput)
    await userEvent.paste('a'.repeat(241))
    await userEvent.tab()

    expect(
      await screen.findByText('The personal note must be 240 characters or fewer.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: SAVE_BUTTON_NAME })).toBeDisabled()
  })
})

describe('EditListDialog — language', () => {
  const LANGUAGE_LABEL = 'Language'

  it('shows a placeholder when the list has no language', () => {
    renderDialog(buildList('creator'))
    expect(screen.getByRole('combobox', { name: LANGUAGE_LABEL })).toHaveTextContent('Not set')
  })

  it('sends the chosen language', async () => {
    const list = buildList('creator')
    mock
      .onPatch(`/admin/lists/${LIST_ID}`)
      .reply(HttpStatus.OK, { list: { ...list, language: 'en' } })
    renderDialog(list)

    await userEvent.click(screen.getByRole('combobox', { name: LANGUAGE_LABEL }))
    await userEvent.click(await screen.findByRole('option', { name: '🇬🇧 English' }))
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    await waitFor(() => {
      expect(readPatchBody()).toEqual({ language: 'en' })
    })
  })

  it('shows the stored language and offers no empty option', async () => {
    renderDialog(buildList('creator', { language: 'fr', isInspiration: true }))
    const select = screen.getByRole('combobox', { name: LANGUAGE_LABEL })
    expect(select).toHaveTextContent('🇫🇷 Français')

    await userEvent.click(select)

    const options = await screen.findAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual(['🇫🇷 Français', '🇬🇧 English'])
  })

  it('does not send an unchanged language with another field', async () => {
    const list = buildList('creator', { language: 'fr' })
    mock.onPatch(`/admin/lists/${LIST_ID}`).reply(HttpStatus.OK, { list })
    renderDialog(list)

    await userEvent.type(screen.getByLabelText(PERSONAL_NOTE_LABEL), 'Hi')
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    await waitFor(() => {
      expect(readPatchBody()).toEqual({ personalNote: 'Hi' })
    })
  })

  it('maps a 422 on the language to the field', async () => {
    mock.onPatch(`/admin/lists/${LIST_ID}`).reply(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: ErrorCode.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      metadata: { issues: [{ path: 'language', message: 'Invalid language.', code: 'custom' }] },
    })
    renderDialog(buildList('creator'))

    await userEvent.click(screen.getByRole('combobox', { name: LANGUAGE_LABEL }))
    await userEvent.click(await screen.findByRole('option', { name: '🇫🇷 Français' }))
    await userEvent.click(screen.getByRole('button', { name: SAVE_BUTTON_NAME }))

    expect(await screen.findByText('Invalid language.')).toBeInTheDocument()
  })
})

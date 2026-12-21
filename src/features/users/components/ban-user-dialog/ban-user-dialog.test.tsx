import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { BAN_REASON_MAX_LENGTH } from '@keimelion/sdk/schemas'
import { apiErrorBody, createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { USER_ID, buildAdminUser } from '@/features/users/users.test-fixtures'
import { BanUserDialog } from './ban-user-dialog'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const BAN_PATH = `/admin/users/${USER_ID}/ban`
const USER = buildAdminUser({ role: 'user', status: 'active' })
const FORBIDDEN_MESSAGE = 'Forbidden'

let mock: ApiMock

beforeEach(() => {
  vi.clearAllMocks()
  mock = createApiMock()
})

afterEach(() => {
  mock.restore()
})

function renderDialog(): ReturnType<typeof vi.fn> {
  const onOpenChange = vi.fn()
  renderWithQueryClient(<BanUserDialog open onOpenChange={onOpenChange} user={USER} />)
  return onOpenChange
}

async function confirmBan(): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: 'Yes, ban user' }))
}

function submitButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Ban user' })
}

describe('BanUserDialog', () => {
  it('sends the trimmed reason once confirmed, then closes', async () => {
    let sentBody: unknown
    mock.onPatch(BAN_PATH).reply((config) => {
      sentBody = config.data
      return [
        HttpStatus.OK,
        {
          user: {
            ...USER,
            bannedAt: '2026-12-01T00:00:00.000Z',
            banReason: 'Spam',
            status: 'banned',
            createdAt: USER.createdAt.toISOString(),
            updatedAt: USER.updatedAt.toISOString(),
          },
        },
      ]
    })
    const onOpenChange = renderDialog()

    await userEvent.type(screen.getByLabelText(/reason/i), '  Spam ')
    await userEvent.click(submitButton())
    expect(await screen.findByRole('alertdialog', { name: 'Ban this user?' })).toBeInTheDocument()
    expect(sentBody).toBeUndefined()
    await confirmBan()

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
    expect(sentBody).toBe(JSON.stringify({ reason: 'Spam' }))
    expect(toast.success).toHaveBeenCalledWith(`${USER.email} has been banned.`, expect.anything())
  })

  it('goes back to the form with the reason kept when the confirmation is declined', async () => {
    const onOpenChange = renderDialog()
    await userEvent.type(screen.getByLabelText(/reason/i), 'Spam')
    await userEvent.click(submitButton())

    await userEvent.click(await screen.findByRole('button', { name: 'No, go back' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(screen.getByLabelText(/reason/i)).toHaveValue('Spam')
    expect(mock.history.patch).toHaveLength(0)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('keeps the submit button disabled until a reason is entered', async () => {
    renderDialog()
    expect(submitButton()).toBeDisabled()

    await userEvent.type(screen.getByLabelText(/reason/i), '   ')

    expect(await screen.findByText('Enter a reason.')).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
  })

  it('rejects a reason over the maximum length', async () => {
    renderDialog()

    await userEvent.click(screen.getByLabelText(/reason/i))
    await userEvent.paste('a'.repeat(BAN_REASON_MAX_LENGTH + 1))

    expect(
      await screen.findByText(
        `The reason must be ${String(BAN_REASON_MAX_LENGTH)} characters or fewer.`,
      ),
    ).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
  })

  it('shows the API message and stays open when the ban is refused', async () => {
    mock
      .onPatch(BAN_PATH)
      .reply(HttpStatus.FORBIDDEN, apiErrorBody(ErrorCode.FORBIDDEN, FORBIDDEN_MESSAGE))
    const onOpenChange = renderDialog()

    await userEvent.type(screen.getByLabelText(/reason/i), 'Spam')
    await userEvent.click(submitButton())
    await confirmBan()

    expect(await screen.findByText(FORBIDDEN_MESSAGE)).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})

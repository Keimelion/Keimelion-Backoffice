import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { apiErrorBody, createApiMock, type ApiMock } from '@/test/api-mock'
import { TooltipProvider } from '@/components/ui/tooltip'
import { renderWithQueryClient } from '@/test/test-utils'
import { USER_ID, buildAdminUser } from '@/features/users/users.test-fixtures'
import { VerifyEmailButton } from './verify-email-button'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const VERIFY_PATH = `/admin/users/${USER_ID}/verify-email`
const USER = buildAdminUser({ emailVerifiedAt: null, status: 'unverified' })
const VERIFIED_AT = '2026-01-02T00:00:00.000Z'

let mock: ApiMock

beforeEach(() => {
  vi.clearAllMocks()
  mock = createApiMock()
})

afterEach(() => {
  mock.restore()
})

async function clickVerify(): Promise<void> {
  renderWithQueryClient(
    <TooltipProvider delayDuration={0}>
      <VerifyEmailButton user={USER} />
    </TooltipProvider>,
  )
  await userEvent.click(
    screen.getByRole('button', { name: `Mark the email of ${USER.email} as verified` }),
  )
}

describe('VerifyEmailButton', () => {
  it('posts to the verify-email endpoint and shows a confirmation toast', async () => {
    mock.onPost(VERIFY_PATH).reply(HttpStatus.OK, {
      user: {
        ...USER,
        emailVerifiedAt: VERIFIED_AT,
        status: 'active',
        createdAt: USER.createdAt.toISOString(),
        updatedAt: USER.updatedAt.toISOString(),
      },
    })

    await clickVerify()

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        `Email ${USER.email} marked as verified.`,
        expect.anything(),
      )
    })
  })

  it('shows the generic error toast when the request fails', async () => {
    mock
      .onPost(VERIFY_PATH)
      .reply(HttpStatus.INTERNAL_SERVER_ERROR, apiErrorBody(ErrorCode.INTERNAL_ERROR, 'Boom'))

    await clickVerify()

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Something went wrong', { description: 'Boom' })
    })
  })
})

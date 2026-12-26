import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpStatus } from '@keimelion/sdk/enums'
import { createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { USER_ID, buildAdminUser } from '@/features/users/users.test-fixtures'
import { UnbanUserDialog } from './unban-user-dialog'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const USER = buildAdminUser({
  role: 'user',
  status: 'banned',
  bannedAt: new Date('2026-12-01T00:00:00.000Z'),
  banReason: 'Repeated spam',
})

let mock: ApiMock

beforeEach(() => {
  vi.clearAllMocks()
  mock = createApiMock()
})

afterEach(() => {
  mock.restore()
})

describe('UnbanUserDialog', () => {
  it('shows the ban reason, lifts the ban and closes', async () => {
    mock.onPatch(`/admin/users/${USER_ID}/unban`).reply(HttpStatus.OK, {
      user: {
        ...USER,
        bannedAt: null,
        banReason: null,
        status: 'active',
        createdAt: USER.createdAt.toISOString(),
        updatedAt: USER.updatedAt.toISOString(),
      },
    })
    const onOpenChange = vi.fn()
    renderWithQueryClient(<UnbanUserDialog open onOpenChange={onOpenChange} user={USER} />)
    expect(screen.getByText(/Repeated spam/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Yes, unban user' }))

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
    expect(mock.history.patch).toHaveLength(1)
    expect(toast.success).toHaveBeenCalledWith(
      `${USER.email} has been unbanned.`,
      expect.anything(),
    )
  })
})

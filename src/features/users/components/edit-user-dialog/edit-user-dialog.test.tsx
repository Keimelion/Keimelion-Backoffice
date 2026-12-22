import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'
import { apiErrorBody, createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { USER_ID, buildAdminUser } from '@/features/users/users.test-fixtures'
import { EditUserDialog } from './edit-user-dialog'

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const INVALID_OPERATION_MESSAGE = 'An invited staff account cannot be downgraded to user.'

const PHOTO: AdminUserDetailParsed['avatar'] = {
  id: '66666666-6666-4666-8666-666666666666',
  hash: 'hash',
  mime: 'image/webp',
  sizeBytes: 1024,
  width: 800,
  height: 800,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  urls: {
    sm: 'https://cdn.example.com/avatar-sm.webp',
    md: 'https://cdn.example.com/avatar-md.webp',
    lg: 'https://cdn.example.com/avatar-lg.webp',
  },
}

let mock: ApiMock

beforeEach(() => {
  mock = createApiMock()
})

afterEach(() => {
  mock.restore()
})

describe('EditUserDialog', () => {
  it('shows the API message when an invited staff account is changed to user', async () => {
    mock
      .onPatch(`/admin/users/${USER_ID}`)
      .reply(
        HttpStatus.BAD_REQUEST,
        apiErrorBody(ErrorCode.INVALID_OPERATION, INVALID_OPERATION_MESSAGE),
      )
    renderWithQueryClient(<EditUserDialog open onOpenChange={vi.fn()} user={buildAdminUser()} />)

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'User' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(screen.getByText(INVALID_OPERATION_MESSAGE)).toBeInTheDocument()
    })
  })

  it('asks for confirmation before demoting a creator and saves once confirmed', async () => {
    mock.onPatch(`/admin/users/${USER_ID}`).reply(HttpStatus.OK, {
      user: buildAdminUser({ role: 'user', status: 'active' }),
    })
    renderWithQueryClient(
      <EditUserDialog
        open
        onOpenChange={vi.fn()}
        user={buildAdminUser({ role: 'creator', status: 'active' })}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'User' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))

    expect(
      await screen.findByRole('alertdialog', { name: 'Remove the creator role?' }),
    ).toBeInTheDocument()
    expect(mock.history.patch).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Yes, change the role' }))

    await waitFor(() => {
      expect(mock.history.patch).toHaveLength(1)
    })
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({ role: 'user' })
  })

  it('removes the photo of a creator without the demotion confirmation', async () => {
    mock.onPatch(`/admin/users/${USER_ID}`).reply(HttpStatus.OK, {
      user: buildAdminUser({ role: 'creator', status: 'active' }),
    })
    renderWithQueryClient(
      <EditUserDialog
        open
        onOpenChange={vi.fn()}
        user={buildAdminUser({ role: 'creator', status: 'active', avatar: PHOTO })}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(mock.history.patch).toHaveLength(1)
    })
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({ clearAvatar: true })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('cancels a creator demotion without calling the API', async () => {
    renderWithQueryClient(
      <EditUserDialog
        open
        onOpenChange={vi.fn()}
        user={buildAdminUser({ role: 'creator', status: 'active' })}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'Moderator' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await userEvent.click(await screen.findByRole('button', { name: 'No, keep creator' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(mock.history.patch).toHaveLength(0)
  })

  it('promotes a user to creator without confirmation', async () => {
    mock.onPatch(`/admin/users/${USER_ID}`).reply(HttpStatus.OK, {
      user: buildAdminUser({ role: 'creator', status: 'active' }),
    })
    renderWithQueryClient(
      <EditUserDialog
        open
        onOpenChange={vi.fn()}
        user={buildAdminUser({ role: 'user', status: 'active' })}
      />,
    )

    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'Creator' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(mock.history.patch).toHaveLength(1)
    })
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({ role: 'creator' })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})

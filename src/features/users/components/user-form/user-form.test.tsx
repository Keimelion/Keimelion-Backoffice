import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderWithQueryClient } from '@/test/test-utils'
import type { UseFormSetError } from 'react-hook-form'
import { UserForm } from './user-form'
import type { UserFormCreateValues, UserFormEditValues } from './user-form'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const MOCK_USER: AdminUserDetailParsed = {
  id: 'u-1',
  email: 'user@keimelion.app',
  username: 'testuser',
  authProvider: 'email' as const,
  role: 'user' as const,
  avatarImageId: null,
  avatar: null,
  isCgvAccepted: true,
  cgvAcceptedAt: null,
  isMarketingOptedIn: false,
  firstName: null,
  lastName: null,
  emailPreferences: { news: false, giftReserved: false },
  locale: 'en' as const,
  defaultCurrency: 'EUR' as const,
  emailVerifiedAt: null,
  emailVerificationDeadlineAt: null,
  lastActiveAt: null,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
  bannedAt: null,
  banReason: null,
  deletedAt: null,
  activatedAt: new Date('2024-01-02T00:00:00.000Z'),
  status: 'active' as const,
  reservationsCount: 0,
}

const EMAIL_PLACEHOLDER = 'name@example.com'

const MOCK_USER_WITH_PHOTO: AdminUserDetailParsed = {
  ...MOCK_USER,
  avatarImageId: 'img-1',
  avatar: {
    id: 'img-1',
    hash: 'h',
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
  },
}

function renderCreateForm(onSubmit = vi.fn(), onDirtyChange = vi.fn()): void {
  renderWithQueryClient(
    <UserForm mode="create" onSubmit={onSubmit} onDirtyChange={onDirtyChange} isPending={false} />,
  )
}

function renderEditForm(
  user: AdminUserDetailParsed = MOCK_USER,
  onSubmit = vi.fn(),
  onDirtyChange = vi.fn(),
): void {
  renderWithQueryClient(
    <UserForm
      mode="edit"
      user={user}
      onSubmit={onSubmit}
      onDirtyChange={onDirtyChange}
      isPending={false}
    />,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('UserForm (create mode)', () => {
  it('renders email, username, and role fields', () => {
    renderCreateForm()
    expect(screen.getByText('Email')).toBeInTheDocument()
    expect(screen.getByText('Username')).toBeInTheDocument()
    expect(screen.getByText('Role')).toBeInTheDocument()
  })

  it('does not render a display name field', () => {
    renderCreateForm()
    expect(screen.queryByText('Display name')).not.toBeInTheDocument()
  })

  it('keeps the submit button disabled while the form is empty (no email)', () => {
    renderCreateForm()
    expect(screen.getByRole('button', { name: /create/i })).toBeDisabled()
  })

  it('enables the submit button once required fields are filled', async () => {
    renderCreateForm()
    await userEvent.type(screen.getByPlaceholderText(EMAIL_PLACEHOLDER), 'new@keimelion.app')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create/i })).toBeEnabled()
    })
  })

  it('keeps the submit button disabled for invalid email after touch', async () => {
    renderCreateForm()
    const emailInput = screen.getByPlaceholderText(EMAIL_PLACEHOLDER)
    await userEvent.type(emailInput, 'not-an-email')
    await userEvent.tab()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create/i })).toBeDisabled()
    })
  })

  it('calls onSubmit with values when form is valid', async () => {
    const onSubmit = vi.fn()
    renderCreateForm(onSubmit)
    await userEvent.type(screen.getByPlaceholderText(EMAIL_PLACEHOLDER), 'new@keimelion.app')
    await userEvent.click(screen.getByRole('button', { name: /create/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled()
    })
  })

  it('displays root error when setError is called with root', async () => {
    const onSubmit = vi.fn(
      (_values: UserFormCreateValues, setError: UseFormSetError<UserFormCreateValues>) => {
        setError('root', { message: 'Server error.' })
      },
    )
    renderCreateForm(onSubmit)
    await userEvent.type(screen.getByPlaceholderText(EMAIL_PLACEHOLDER), 'new@keimelion.app')
    await userEvent.click(screen.getByRole('button', { name: /create/i }))
    await waitFor(() => {
      expect(screen.getByText('Server error.')).toBeInTheDocument()
    })
  })

  it('reports dirty state through onDirtyChange as the user types', async () => {
    const onDirtyChange = vi.fn()
    renderCreateForm(vi.fn(), onDirtyChange)
    expect(onDirtyChange).toHaveBeenLastCalledWith(false)
    await userEvent.type(screen.getByPlaceholderText(EMAIL_PLACEHOLDER), 'x')
    await waitFor(() => {
      expect(onDirtyChange).toHaveBeenLastCalledWith(true)
    })
  })
})

describe('UserForm (create mode) roles', () => {
  it('offers every role and defaults to user', async () => {
    renderCreateForm()
    const combobox = screen.getByRole('combobox')
    expect(combobox).toHaveTextContent('User')
    await userEvent.click(combobox)
    expect(await screen.findByRole('option', { name: 'Moderator' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Admin' })).toBeInTheDocument()
  })

  it('submits the default user role with the create values', async () => {
    const onSubmit = vi.fn()
    renderCreateForm(onSubmit)
    await userEvent.type(screen.getByPlaceholderText(EMAIL_PLACEHOLDER), 'new@keimelion.app')
    await userEvent.click(screen.getByRole('button', { name: /create/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { email: 'new@keimelion.app', username: null, role: 'user' },
        expect.any(Function),
      )
    })
  })
})

describe('UserForm (edit mode)', () => {
  it('offers the user role and submits a staff account downgrade', async () => {
    const onSubmit = vi.fn()
    renderEditForm({ ...MOCK_USER, role: 'moderator', status: 'invited' }, onSubmit)
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'User' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ role: 'user' }, expect.any(Function))
    })
  })

  it('renders only the role field', () => {
    renderEditForm()
    expect(screen.getByText('Role')).toBeInTheDocument()
    expect(screen.queryByText('Email')).not.toBeInTheDocument()
    expect(screen.queryByText('Username')).not.toBeInTheDocument()
  })

  it('renders the user header with avatar initial fallback and email', () => {
    renderEditForm()
    expect(screen.getByRole('img', { name: 'testuser' })).toHaveTextContent('T')
    expect(screen.getByText('user@keimelion.app')).toBeInTheDocument()
  })

  it('renders the uploaded avatar in the header when provided', () => {
    renderEditForm(MOCK_USER_WITH_PHOTO)
    const img = screen.getByAltText('testuser')
    expect(img.tagName).toBe('IMG')
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/avatar-md.webp')
  })

  it('offers no photo removal for an account without a photo', () => {
    renderEditForm()
    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument()
  })

  it('removes the photo on save, without the role nor its warning', async () => {
    const onSubmit = vi.fn()
    renderEditForm(MOCK_USER_WITH_PHOTO, onSubmit)
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }))
    expect(screen.getByRole('img', { name: 'testuser' })).toHaveTextContent('T')
    expect(screen.getByRole('status')).toHaveTextContent('The photo will be removed when you save.')
    expect(screen.queryByText(/changing this user.*sign them out/i)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ clearAvatar: true }, expect.any(Function))
    })
  })

  it('brings the photo back before saving', async () => {
    renderEditForm(MOCK_USER_WITH_PHOTO)
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Keep photo' }))
    expect(screen.getByAltText('testuser')).toHaveAttribute(
      'src',
      'https://cdn.example.com/avatar-md.webp',
    )
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled()
  })

  it('sends the role and the photo removal together', async () => {
    const onSubmit = vi.fn()
    renderEditForm(MOCK_USER_WITH_PHOTO, onSubmit)
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }))
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: 'Moderator' }))
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { role: 'moderator', clearAvatar: true },
        expect.any(Function),
      )
    })
  })

  it('keeps the submit button disabled when role is unchanged', () => {
    renderEditForm()
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled()
  })

  it('does not show the role change warning when form is not dirty', () => {
    renderEditForm()
    expect(screen.queryByText(/changing this user.*sign them out/i)).not.toBeInTheDocument()
  })

  it('shows root error via setError', async () => {
    const onSubmit = vi.fn(
      (_values: UserFormEditValues, setError: UseFormSetError<UserFormEditValues>) => {
        setError('root', { message: 'Update failed.' })
      },
    )
    renderEditForm(MOCK_USER, onSubmit)
    const combobox = screen.getByRole('combobox')
    await userEvent.click(combobox)
    const adminOption = await screen.findByRole('option', { name: /admin/i })
    await userEvent.click(adminOption)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save/i })).toBeEnabled()
    })
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await waitFor(() => {
      expect(screen.getByText('Update failed.')).toBeInTheDocument()
    })
  })
})

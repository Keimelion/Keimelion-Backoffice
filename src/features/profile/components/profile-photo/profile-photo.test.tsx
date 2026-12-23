import { createElement, useEffect, useEffectEvent } from 'react'
import type { Area } from 'react-easy-crop'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import type { UserDetailParsed } from '@keimelion/sdk/schemas'
import { renderWithQueryClient } from '@/test/test-utils'

const cropping = vi.hoisted(() => ({
  cropPhoto: vi.fn<(crop: PhotoCrop, maxWidthPx: number) => Promise<File>>(),
}))

vi.mock('@/lib/crop-photo', () => ({ ...cropping, QUARTER_TURN_DEGREES: 90 }))
vi.mock('react-easy-crop', () => ({ default: CropperStub }))
vi.mock('@/data-access/users/profile.api', () => ({ updateMe: vi.fn() }))
vi.mock('@/data-access/_shared/auth-storage', () => ({
  getAccessToken: vi.fn(() => null),
  getRefreshToken: vi.fn(() => null),
  rotateTokens: vi.fn(),
  updateStoredUser: vi.fn(),
}))
vi.mock('@/lib/query-client', async () => {
  const { QueryClient } = await import('@tanstack/react-query')
  return { queryClient: new QueryClient() }
})
vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

import { updateMe } from '@/data-access/users/profile.api'
import { ProfilePhoto } from '@/features/profile/components/profile-photo'
import type { PhotoCrop } from '@/lib/crop-photo'

const PHOTO_URL = 'blob:photo'
const CROP_AREA: Area = { x: 10, y: 20, width: 300, height: 300 }
const PHOTO = new File(['photo'], 'photo.png', { type: 'image/png' })
const CROPPED_PHOTO = new File(['cropped'], 'photo.jpg', { type: 'image/jpeg' })
const CREATED_AT = new Date('2024-01-01T00:00:00.000Z')

const USER: UserDetailParsed = {
  id: 'u-1',
  email: 'admin@keimelion.app',
  username: 'adminuser',
  authProvider: 'email',
  role: 'admin',
  avatarImageId: null,
  avatar: null,
  isCgvAccepted: true,
  cgvAcceptedAt: null,
  isMarketingOptedIn: false,
  firstName: null,
  lastName: null,
  emailPreferences: { news: false, giftReserved: false },
  locale: 'en',
  defaultCurrency: 'EUR',
  emailVerifiedAt: null,
  emailVerificationDeadlineAt: null,
  lastActiveAt: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
}

const USER_WITH_PHOTO: UserDetailParsed = {
  ...USER,
  avatarImageId: 'image-1',
  avatar: {
    id: 'image-1',
    hash: 'a'.repeat(64),
    mime: 'image/jpeg',
    sizeBytes: 1,
    width: 800,
    height: 800,
    createdAt: CREATED_AT,
    urls: {
      sm: 'https://cdn.example.com/sm.webp',
      md: 'https://cdn.example.com/md.webp',
      lg: 'https://cdn.example.com/lg.webp',
    },
  },
}

interface CropperStubProps {
  rotation: number
  onCropComplete: (area: Area, areaPixels: Area) => void
  mediaProps: React.ImgHTMLAttributes<HTMLImageElement>
}

function CropperStub({
  rotation,
  onCropComplete,
  mediaProps,
}: CropperStubProps): React.JSX.Element {
  const emitCrop = useEffectEvent(() => {
    onCropComplete(CROP_AREA, CROP_AREA)
  })
  useEffect(() => {
    emitCrop()
  }, [rotation])
  return createElement('img', { 'data-testid': 'cropped-photo', ...mediaProps })
}

function renderPhoto(user: UserDetailParsed): void {
  renderWithQueryClient(<ProfilePhoto user={user} className="size-16" />)
}

function getPhotoInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')
  if (input === null) throw new Error('No photo input')
  return input
}

describe('ProfilePhoto', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    URL.createObjectURL = vi.fn(() => PHOTO_URL)
    URL.revokeObjectURL = vi.fn()
    cropping.cropPhoto.mockResolvedValue(CROPPED_PHOTO)
  })

  it('opens a frame to choose a photo when there is none yet', async () => {
    renderPhoto(USER)
    await userEvent.click(screen.getByRole('button', { name: 'Add a photo' }))

    const dialog = screen.getByRole('dialog', { name: 'Profile photo' })
    expect(within(dialog).getByRole('button', { name: /Choose a photo/ })).toBeInTheDocument()
    expect(within(dialog).getByText('JPEG, PNG or WebP, 10 MB max.')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument()
  })

  it('crops and rotates the chosen photo, then uploads the result', async () => {
    vi.mocked(updateMe).mockResolvedValue(USER_WITH_PHOTO)
    renderPhoto(USER)
    await userEvent.upload(getPhotoInput(), PHOTO)
    await screen.findByTestId('cropped-photo')
    await userEvent.click(screen.getByRole('button', { name: 'Rotate left' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save photo' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(cropping.cropPhoto).toHaveBeenCalledWith(
      {
        photoUrl: PHOTO_URL,
        area: CROP_AREA,
        quarterTurns: 3,
      },
      800,
    )
    expect(updateMe).toHaveBeenCalledExactlyOnceWith({}, CROPPED_PHOTO)
  })

  it('opens the crop when a photo is dropped on the page', async () => {
    renderPhoto(USER)
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [PHOTO] } })

    expect(await screen.findByRole('dialog', { name: 'Crop your photo' })).toBeInTheDocument()
  })

  it('removes the photo', async () => {
    vi.mocked(updateMe).mockResolvedValue(USER)
    renderPhoto(USER_WITH_PHOTO)
    await userEvent.click(screen.getByRole('button', { name: 'Edit profile photo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updateMe).toHaveBeenCalledExactlyOnceWith({ clearAvatar: true }, null)
  })

  it('refuses a file of another type without calling the API', async () => {
    renderPhoto(USER)
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(getPhotoInput(), new File(['x'], 'photo.gif', { type: 'image/gif' }))

    expect(
      await screen.findByText('Only JPEG, PNG and WebP images are accepted.'),
    ).toBeInTheDocument()
    expect(updateMe).not.toHaveBeenCalled()
  })

  it('keeps the crop open and says why when the upload fails', async () => {
    vi.mocked(updateMe).mockRejectedValue(
      new ApiError({
        code: ErrorCode.PAYLOAD_TOO_LARGE,
        message: 'Too large',
        status: 413,
        metadata: {},
      }),
    )
    renderPhoto(USER)
    await userEvent.upload(getPhotoInput(), PHOTO)
    await screen.findByTestId('cropped-photo')
    await userEvent.click(screen.getByRole('button', { name: 'Save photo' }))

    const dialog = await screen.findByRole('dialog', { name: 'Crop your photo' })
    expect(await within(dialog).findByText('This image is too large.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Save photo' })).toBeEnabled()
  })
})

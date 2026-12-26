import { createElement, useEffect, useEffectEvent } from 'react'
import type { Area } from 'react-easy-crop'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import type { AdminListDetailParsed } from '@keimelion/sdk/schemas'
import { TooltipProvider } from '@/components/ui/tooltip'
import { buildAdminUser } from '@/features/users/users.test-fixtures'
import type { PhotoCrop } from '@/lib/crop-photo'
import { apiErrorBody, createApiMock, type ApiMock } from '@/test/api-mock'
import { renderWithQueryClient } from '@/test/test-utils'
import { EditListDialog } from './edit-list-dialog'

const cropping = vi.hoisted(() => ({
  cropPhoto: vi.fn<(crop: PhotoCrop, maxWidthPx: number) => Promise<File>>(),
  area: { current: { x: 0, y: 0, width: 0, height: 0 } },
}))

vi.mock('react-easy-crop', () => ({ default: CropperStub }))
vi.mock('@/lib/crop-photo', () => ({ cropPhoto: cropping.cropPhoto, QUARTER_TURN_DEGREES: 90 }))
vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/features/tags/hooks/use-admin-tags', () => ({
  useAdminTags: () => ({ data: undefined, isLoading: false, isError: false }),
}))
vi.mock('@/features/occasion-types/hooks/use-occasion-types', () => ({
  useOccasionTypes: () => ({ data: [], isLoading: false, isError: false }),
}))

const PHOTO_URL = 'blob:cover'
const PHOTO = new File(['photo'], 'nursery.png', { type: 'image/png' })
const CROPPED_COVER = new File(['cropped'], 'photo.jpg', { type: 'image/jpeg' })
const LARGE_AREA: Area = { x: 0, y: 0, width: 1500, height: 1000 }
const SMALL_AREA: Area = { x: 0, y: 0, width: 900, height: 600 }

interface CropperStubProps {
  aspect: number
  onCropComplete: (area: Area, areaPixels: Area) => void
  mediaProps: React.ImgHTMLAttributes<HTMLImageElement>
}

function CropperStub({ aspect, onCropComplete, mediaProps }: CropperStubProps): React.JSX.Element {
  const emitCrop = useEffectEvent(() => {
    onCropComplete(cropping.area.current, cropping.area.current)
  })
  useEffect(() => {
    emitCrop()
  }, [])
  return createElement('img', {
    'data-testid': 'cropped-photo',
    'data-aspect': aspect,
    ...mediaProps,
  })
}

const LIST_ID = '11111111-1111-4111-8111-111111111111'
const LIST_PATH = `/admin/lists/${LIST_ID}`

const COVER_IMAGE: NonNullable<AdminListDetailParsed['coverImage']> = {
  id: '70000000-0000-4000-8000-000000000001',
  hash: 'a'.repeat(64),
  mime: 'image/webp',
  sizeBytes: 1,
  width: 1500,
  height: 1000,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  urls: {
    sm: 'https://cdn.example.com/sm.webp',
    md: 'https://cdn.example.com/md.webp',
    lg: 'https://cdn.example.com/lg.webp',
  },
}

function buildList(overrides: Partial<AdminListDetailParsed>): AdminListDetailParsed {
  return {
    id: LIST_ID,
    title: 'Birthday wishlist',
    slug: 'birthday-wishlist',
    description: null,
    visibility: 'public',
    occasionTypeId: null,
    eventDate: null,
    personalNote: null,
    isInspiration: true,
    coverImage: null,
    language: 'en',
    owner: buildAdminUser({ role: 'creator' }),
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

function getPhotoInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')
  if (input === null) throw new Error('No photo input')
  return input
}

async function cropNewCover(): Promise<void> {
  await userEvent.upload(getPhotoInput(), PHOTO)
  await screen.findByTestId('cropped-photo')
  await userEvent.click(screen.getByRole('button', { name: 'Use this photo' }))
  await screen.findByRole('img', { name: 'Cover of the list' })
}

async function save(): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name: /save changes/i }))
}

let mock: ApiMock

beforeEach(() => {
  mock = createApiMock()
  URL.createObjectURL = vi.fn(() => PHOTO_URL)
  URL.revokeObjectURL = vi.fn()
  cropping.area.current = LARGE_AREA
  cropping.cropPhoto.mockResolvedValue(CROPPED_COVER)
})

afterEach(() => {
  mock.restore()
})

describe('EditListDialog — cover', () => {
  it('sits in the inspiration section', () => {
    renderDialog(buildList({}))

    const section = screen.getByRole('region', { name: 'Inspiration' })
    expect(within(section).getByRole('button', { name: 'Add a cover' })).toBeInTheDocument()
  })

  it('is only offered while the list is published to inspiration', async () => {
    renderDialog(buildList({ isInspiration: false }))
    expect(screen.queryByRole('group', { name: 'Cover photo' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('switch', { name: 'Publish to inspiration' }))
    expect(screen.getByRole('group', { name: 'Cover photo' })).toBeInTheDocument()
    await cropNewCover()

    await userEvent.click(screen.getByRole('switch', { name: 'Publish to inspiration' }))
    expect(screen.queryByRole('group', { name: 'Cover photo' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled()
  })

  it('crops the chosen photo in 3:2, previews it, then uploads only the cover', async () => {
    mock.onPatch(LIST_PATH).reply(HttpStatus.OK, { list: buildList({ coverImage: COVER_IMAGE }) })
    renderDialog(buildList({}))

    await cropNewCover()
    expect(screen.getByRole('img', { name: 'Cover of the list' })).toHaveAttribute('src', PHOTO_URL)
    expect(cropping.cropPhoto).toHaveBeenCalledWith(
      { photoUrl: PHOTO_URL, area: LARGE_AREA, quarterTurns: 0 },
      1600,
    )
    await save()

    await waitFor(() => {
      expect(mock.history.patch).toHaveLength(1)
    })
    const body = mock.history.patch[0]?.data as FormData
    expect([...body.keys()]).toEqual(['image'])
    expect(body.get('image')).toBeInstanceOf(File)
  })

  it('refuses a crop under 1200 pixels wide', async () => {
    cropping.area.current = SMALL_AREA
    renderDialog(buildList({}))

    await userEvent.upload(getPhotoInput(), PHOTO)

    expect(await screen.findByText(/This photo is too small here/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use this photo' })).toBeDisabled()
  })

  it('removes the current cover once saved', async () => {
    mock.onPatch(LIST_PATH).reply(HttpStatus.OK, { list: buildList({}) })
    renderDialog(buildList({ coverImage: COVER_IMAGE }))
    expect(screen.getByRole('img', { name: 'Cover of the list' })).toHaveAttribute(
      'src',
      COVER_IMAGE.urls.md,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Remove cover' }))
    expect(screen.queryByRole('img', { name: 'Cover of the list' })).not.toBeInTheDocument()
    await save()

    await waitFor(() => {
      expect(mock.history.patch).toHaveLength(1)
    })
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({ clearCoverImage: true })
  })

  it('shows a cover rejected by the API next to the field', async () => {
    mock
      .onPatch(LIST_PATH)
      .reply(HttpStatus.BAD_REQUEST, apiErrorBody(ErrorCode.INVALID_IMAGE, 'refused'))
    renderDialog(buildList({}))
    await cropNewCover()

    await save()

    expect(await screen.findByText('This file is not a valid image.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Cover of the list' })).toBeInTheDocument()
  })
})

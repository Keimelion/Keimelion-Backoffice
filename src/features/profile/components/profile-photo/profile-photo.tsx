'use client'

import type { UserDetailParsed } from '@keimelion/sdk/schemas'
import { useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import type { PhotoCrop } from '@/features/profile/crop-photo'
import { usePageFileDrop } from '@/features/profile/hooks/use-page-file-drop'
import { useSavePhoto } from '@/features/profile/hooks/use-save-photo'
import { useTranslate } from '@/lib/i18n/use-translate'
import { PHOTO_ACCEPT, resolvePhotoFileErrorId } from '@/features/profile/photo-file'
import { resolveImageUploadErrorMessageId } from '@/lib/resolve-image-upload-error'
import { PhotoDialog } from './photo-dialog'
import { PhotoAvatar } from './photo-avatar'

interface ProfilePhotoProps {
  user: UserDetailParsed
  className: string
}

export function ProfilePhoto({ user, className }: ProfilePhotoProps): React.JSX.Element {
  const t = useTranslate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pickedUrl, setPickedUrl] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const update = useSavePhoto()
  const hasPhoto = user.avatar !== null
  const pickPhoto = (): void => {
    inputRef.current?.click()
  }
  const discardPicked = (): void => {
    if (pickedUrl !== null) URL.revokeObjectURL(pickedUrl)
    setPickedUrl(null)
    setErrorMessage(null)
  }
  const close = (): void => {
    discardPicked()
    setIsOpen(false)
  }
  const openPicked = (photo: File): void => {
    if (update.isPending) return
    if (pickedUrl !== null) URL.revokeObjectURL(pickedUrl)
    const errorId = resolvePhotoFileErrorId(photo)
    setErrorMessage(errorId === null ? null : t(errorId))
    setPickedUrl(errorId === null ? URL.createObjectURL(photo) : null)
    setIsOpen(true)
  }
  const savePhoto = (crop: PhotoCrop | null): void => {
    setErrorMessage(null)
    update.mutate(crop, {
      onSuccess: close,
      onError: (error) => {
        const errorId = resolveImageUploadErrorMessageId(error)
        setErrorMessage(errorId === null ? error.message : t(errorId))
      },
    })
  }
  const isDraggingPhoto = usePageFileDrop(openPicked)
  return (
    <>
      <button
        type="button"
        aria-label={t(hasPhoto ? 'profile.photo.edit' : 'profile.photo.add')}
        data-dragging={isDraggingPhoto || undefined}
        aria-haspopup="dialog"
        className="group/photo relative shrink-0 cursor-pointer rounded-full transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none data-dragging:scale-115"
        onClick={() => {
          setIsOpen(true)
        }}
      >
        <PhotoAvatar user={user} className={className} />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover/photo:opacity-100 group-focus-visible/photo:opacity-100 group-data-dragging/photo:opacity-100"
        >
          <Pencil className="size-6" />
        </span>
        <span
          aria-hidden="true"
          className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border border-border bg-background text-foreground lg:not-pointer-coarse:hidden"
        >
          <Pencil className="size-3.5" />
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        tabIndex={-1}
        onChange={(event) => {
          const photo = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (photo !== undefined) openPicked(photo)
        }}
      />
      <PhotoDialog
        user={user}
        open={isOpen}
        pickedUrl={pickedUrl}
        errorMessage={errorMessage}
        isSaving={update.isPending}
        onSave={savePhoto}
        isDragging={isDraggingPhoto}
        onPick={pickPhoto}
        onUnreadable={() => {
          discardPicked()
          setErrorMessage(t('common.image_upload.error.invalid'))
        }}
        onClose={close}
      />
    </>
  )
}

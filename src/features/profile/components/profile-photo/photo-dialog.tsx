'use client'

import type { UserDetailParsed } from '@keimelion/sdk/schemas'
import { useState } from 'react'
import { Camera } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PhotoCropFrames, PhotoCropper } from '@/components/shared/photo-cropper'
import { Button } from '@/components/ui/button'
import type { PhotoCrop } from '@/lib/crop-photo'
import { useTranslate } from '@/lib/i18n/use-translate'
import { PhotoDropFrame } from './photo-drop-frame'
import { PhotoAvatar } from './photo-avatar'

interface PhotoDialogProps {
  user: UserDetailParsed
  open: boolean
  pickedUrl: string | null
  errorMessage: string | null
  isSaving: boolean
  onSave: (crop: PhotoCrop | null) => void
  isDragging: boolean
  onPick: () => void
  onUnreadable: () => void
  onClose: () => void
}

export function PhotoDialog({
  user,
  open,
  pickedUrl,
  errorMessage,
  isSaving,
  onSave,
  isDragging,
  onPick,
  onUnreadable,
  onClose,
}: PhotoDialogProps): React.JSX.Element {
  const t = useTranslate()
  const [latestCrop, setLatestCrop] = useState<PhotoCrop | null>(null)
  const isCropping = pickedUrl !== null
  const crop = latestCrop?.photoUrl === pickedUrl ? latestCrop : null
  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isSaving) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md sm:min-w-[28rem]">
        <DialogHeader>
          <DialogTitle>
            {t(isCropping ? 'profile.photo.crop_title' : 'profile.photo.title')}
          </DialogTitle>
          <DialogDescription>
            {t(isCropping ? 'profile.photo.crop_description' : 'profile.photo.hint')}
          </DialogDescription>
        </DialogHeader>
        <PhotoDialogBody
          user={user}
          pickedUrl={pickedUrl}
          isSaving={isSaving}
          isDragging={isDragging}
          onCropChange={setLatestCrop}
          onPick={onPick}
          onUnreadable={onUnreadable}
        />
        <p role="alert" className="text-center text-sm font-medium text-destructive empty:hidden">
          {errorMessage}
        </p>
        {isCropping ? (
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
              {t('profile.photo.crop_cancel')}
            </Button>
            <Button
              type="button"
              disabled={crop === null || isSaving}
              onClick={() => {
                if (crop !== null) onSave(crop)
              }}
            >
              {t(isSaving ? 'profile.photo.saving' : 'profile.photo.crop_save')}
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter>
            {user.avatar === null ? null : (
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => {
                  onSave(null)
                }}
              >
                {t('profile.photo.remove')}
              </Button>
            )}
            <Button type="button" disabled={isSaving} onClick={onPick}>
              <Camera aria-hidden="true" />
              {t(user.avatar === null ? 'profile.photo.add' : 'profile.photo.change')}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface PhotoDialogBodyProps {
  user: UserDetailParsed
  pickedUrl: string | null
  isSaving: boolean
  isDragging: boolean
  onCropChange: (crop: PhotoCrop) => void
  onPick: () => void
  onUnreadable: () => void
}

function PhotoDialogBody({
  user,
  pickedUrl,
  isSaving,
  isDragging,
  onCropChange,
  onPick,
  onUnreadable,
}: PhotoDialogBodyProps): React.JSX.Element {
  if (pickedUrl !== null) {
    return (
      <PhotoCropper
        key={pickedUrl}
        frame={PhotoCropFrames.CIRCLE}
        photoUrl={pickedUrl}
        isDisabled={isSaving}
        onCropChange={onCropChange}
        onUnreadable={onUnreadable}
      />
    )
  }
  if (user.avatar === null) return <PhotoDropFrame isDragging={isDragging} onPick={onPick} />
  return <PhotoAvatar user={user} className="mx-auto my-2 size-40 text-6xl" />
}

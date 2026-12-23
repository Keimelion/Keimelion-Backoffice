'use client'

import { useState } from 'react'
import { PhotoCropFrames, PhotoCropper } from '@/components/shared/photo-cropper'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { PhotoCrop } from '@/lib/crop-photo'
import { useTranslate } from '@/lib/i18n/use-translate'
import { MIN_COVER_HEIGHT_PX, MIN_COVER_WIDTH_PX } from './cover-size'

interface CoverCropDialogProps {
  pickedUrl: string | null
  isCropping: boolean
  onConfirm: (crop: PhotoCrop) => void
  onUnreadable: () => void
  onClose: () => void
}

export function CoverCropDialog({
  pickedUrl,
  isCropping,
  onConfirm,
  onUnreadable,
  onClose,
}: CoverCropDialogProps): React.JSX.Element {
  const t = useTranslate()
  const [latestCrop, setLatestCrop] = useState<PhotoCrop | null>(null)
  const crop = latestCrop?.photoUrl === pickedUrl ? latestCrop : null
  const isTooSmall = crop !== null && crop.area.width < MIN_COVER_WIDTH_PX
  return (
    <Dialog
      open={pickedUrl !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isCropping) onClose()
      }}
    >
      <DialogContent className="sm:max-w-lg sm:min-w-[28rem]">
        <DialogHeader>
          <DialogTitle>{t('lists.form.cover_crop_title')}</DialogTitle>
          <DialogDescription>{t('lists.form.cover_crop_description')}</DialogDescription>
        </DialogHeader>
        {pickedUrl === null ? null : (
          <PhotoCropper
            key={pickedUrl}
            frame={PhotoCropFrames.COVER}
            photoUrl={pickedUrl}
            isDisabled={isCropping}
            onCropChange={setLatestCrop}
            onUnreadable={onUnreadable}
          />
        )}
        <p role="alert" className="text-center text-sm font-medium text-destructive empty:hidden">
          {isTooSmall
            ? t('lists.form.cover_too_small', {
                width: String(MIN_COVER_WIDTH_PX),
                height: String(MIN_COVER_HEIGHT_PX),
              })
            : null}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isCropping} onClick={onClose}>
            {t('lists.form.cover_crop_cancel')}
          </Button>
          <Button
            type="button"
            disabled={crop === null || isTooSmall || isCropping}
            onClick={() => {
              if (crop !== null) onConfirm(crop)
            }}
          >
            {t('lists.form.cover_crop_save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { REMOVED_COVER } from '@/features/lists/lists.input-schemas'
import type { ListCoverChange, EditListFormValues } from '@/features/lists/lists.input-schemas'
import { cropPhoto } from '@/lib/crop-photo'
import type { PhotoCrop } from '@/lib/crop-photo'
import { translate } from '@/lib/i18n/translate'
import { resolvePhotoFileErrorId } from '@/lib/photo-file'

const MAX_COVER_WIDTH_PX = 1600

interface CoverPicker {
  shownUrl: string | null
  pickedUrl: string | null
  isCropping: boolean
  pick: (photo: File) => void
  confirmCrop: (crop: PhotoCrop) => void
  remove: () => void
  cancelCrop: () => void
  rejectUnreadable: () => void
}

export function useCoverPicker(currentCoverUrl: string | null): CoverPicker {
  const { clearErrors, setError, setValue, watch } = useFormContext<EditListFormValues>()
  const [pickedUrl, setPickedUrl] = useOwnedObjectUrl()
  const [newCoverUrl, setNewCoverUrl] = useOwnedObjectUrl()
  const [isCropping, setIsCropping] = useState(false)
  const coverChange = watch('coverChange')
  const changeCover = (change: ListCoverChange): void => {
    clearErrors('coverChange')
    setValue('coverChange', change, { shouldDirty: true })
  }
  const rejectUnreadable = (): void => {
    setPickedUrl(null)
    setError('coverChange', { message: translate('common.image_upload.error.invalid') })
  }
  const cropPicked = async (crop: PhotoCrop): Promise<void> => {
    setIsCropping(true)
    try {
      const cover = await cropPhoto(crop, MAX_COVER_WIDTH_PX)
      changeCover(cover)
      setNewCoverUrl(URL.createObjectURL(cover))
      setPickedUrl(null)
    } catch {
      rejectUnreadable()
    } finally {
      setIsCropping(false)
    }
  }
  return {
    shownUrl: coverChange === REMOVED_COVER ? null : (newCoverUrl ?? currentCoverUrl),
    pickedUrl,
    isCropping,
    pick: (photo) => {
      const errorId = resolvePhotoFileErrorId(photo)
      if (errorId !== null) {
        setError('coverChange', { message: translate(errorId) })
        return
      }
      clearErrors('coverChange')
      setPickedUrl(URL.createObjectURL(photo))
    },
    confirmCrop: (crop) => {
      void cropPicked(crop)
    },
    remove: () => {
      changeCover(currentCoverUrl === null ? null : REMOVED_COVER)
      setNewCoverUrl(null)
    },
    cancelCrop: () => {
      setPickedUrl(null)
    },
    rejectUnreadable,
  }
}

function useOwnedObjectUrl(): [string | null, (url: string | null) => void] {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (url === null) return undefined
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [url])
  return [url, setUrl]
}

'use client'

import Image from 'next/image'
import { useRef } from 'react'
import type { Control } from 'react-hook-form'
import { Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { EditListFormValues } from '@/features/lists/lists.input-schemas'
import { useTranslate } from '@/lib/i18n/use-translate'
import { PHOTO_ACCEPT } from '@/lib/photo-file'
import { CoverCropDialog } from './cover-crop-dialog'
import { MIN_COVER_HEIGHT_PX, MIN_COVER_WIDTH_PX } from './cover-size'
import { useCoverPicker } from './use-cover-picker'

interface CoverFieldProps {
  control: Control<EditListFormValues>
  currentCoverUrl: string | null
  isDisabled: boolean
}

export function CoverField({
  control,
  currentCoverUrl,
  isDisabled,
}: CoverFieldProps): React.JSX.Element {
  const t = useTranslate()
  const inputRef = useRef<HTMLInputElement>(null)
  const picker = useCoverPicker(currentCoverUrl)
  return (
    <FormField
      control={control}
      name="coverChange"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t('lists.form.cover_label')}</FormLabel>
          <FormControl>
            <div
              role="group"
              aria-label={t('lists.form.cover_label')}
              className="flex flex-col items-start gap-3"
            >
              {picker.shownUrl === null ? null : <CoverPreview url={picker.shownUrl} />}
              <div className="flex flex-wrap gap-2">
                <Button
                  ref={field.ref}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isDisabled}
                  onBlur={field.onBlur}
                  onClick={() => inputRef.current?.click()}
                >
                  <Camera aria-hidden="true" />
                  {t(picker.shownUrl === null ? 'lists.form.cover_add' : 'lists.form.cover_change')}
                </Button>
                {picker.shownUrl === null ? null : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isDisabled}
                    onClick={picker.remove}
                  >
                    {t('lists.form.cover_remove')}
                  </Button>
                )}
              </div>
            </div>
          </FormControl>
          <input
            ref={inputRef}
            type="file"
            accept={PHOTO_ACCEPT}
            hidden
            tabIndex={-1}
            onChange={(event) => {
              const photo = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (photo !== undefined) picker.pick(photo)
            }}
          />
          <FormDescription>
            {t('lists.form.cover_hint', {
              width: String(MIN_COVER_WIDTH_PX),
              height: String(MIN_COVER_HEIGHT_PX),
            })}
          </FormDescription>
          <FormMessage />
          <CoverCropDialog
            pickedUrl={picker.pickedUrl}
            isCropping={picker.isCropping}
            onConfirm={picker.confirmCrop}
            onUnreadable={picker.rejectUnreadable}
            onClose={picker.cancelCrop}
          />
        </FormItem>
      )}
    />
  )
}

interface CoverPreviewProps {
  url: string
}

function CoverPreview({ url }: CoverPreviewProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <span className="relative block aspect-3/2 w-full max-w-[280px] overflow-hidden rounded-md border border-border bg-muted">
      <Image
        src={url}
        alt={t('lists.form.cover_alt')}
        fill
        unoptimized
        referrerPolicy="no-referrer"
        className="object-cover"
      />
    </span>
  )
}

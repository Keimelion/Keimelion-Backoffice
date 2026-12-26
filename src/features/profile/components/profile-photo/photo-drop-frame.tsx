'use client'

import { Camera } from 'lucide-react'
import { useTranslate } from '@/lib/i18n/use-translate'

interface PhotoDropFrameProps {
  isDragging: boolean
  onPick: () => void
}

export function PhotoDropFrame({ isDragging, onPick }: PhotoDropFrameProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      data-dragging={isDragging || undefined}
      className="mx-auto flex aspect-square w-full max-sm:max-w-[320px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input bg-muted p-6 text-center transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none data-dragging:border-primary data-dragging:bg-accent"
      onClick={onPick}
    >
      <span
        aria-hidden="true"
        className="mb-1 flex size-14 items-center justify-center rounded-full bg-background text-foreground"
      >
        <Camera className="size-6" />
      </span>
      <span className="text-sm font-semibold text-foreground">{t('profile.photo.choose')}</span>
      <span className="text-sm text-foreground pointer-coarse:hidden">
        {t('profile.photo.drop_hint')}
      </span>
    </button>
  )
}

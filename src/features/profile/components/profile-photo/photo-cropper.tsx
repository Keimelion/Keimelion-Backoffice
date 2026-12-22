'use client'

import { useId, useRef, useState } from 'react'
import Cropper from 'react-easy-crop'
import { Minus, Plus, RotateCcw, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QUARTER_TURN_DEGREES } from '@/features/profile/crop-photo'
import type { PhotoCrop } from '@/features/profile/crop-photo'
import { useIsSettled } from '@/features/profile/hooks/use-is-settled'
import { useTranslate } from '@/lib/i18n/use-translate'

const SQUARE_ASPECT = 1
const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.05
const KEYBOARD_STEP_PX = 8
const UPRIGHT = 0
const QUARTER_TURNS_PER_TURN = 4
const RIGHT_TURN = 1
const LEFT_TURN = QUARTER_TURNS_PER_TURN - RIGHT_TURN
const CENTERED = { x: 0, y: 0 }

interface PhotoCropperProps {
  photoUrl: string
  isDisabled: boolean
  onCropChange: (crop: PhotoCrop) => void
  onUnreadable: () => void
}

export function PhotoCropper({
  photoUrl,
  isDisabled,
  onCropChange,
  onUnreadable,
}: PhotoCropperProps): React.JSX.Element {
  const t = useTranslate()
  const zoomId = useId()
  const [crop, setCrop] = useState(CENTERED)
  const [quarterTurns, setQuarterTurns] = useState(UPRIGHT)
  const [zoom, setZoom] = useState(MIN_ZOOM)
  const frameRef = useRef<HTMLDivElement>(null)
  const isSettled = useIsSettled(frameRef)
  const rotate = (addedTurns: number): void => {
    setCrop(CENTERED)
    setQuarterTurns((turns) => (turns + addedTurns) % QUARTER_TURNS_PER_TURN)
  }
  return (
    <div className="flex flex-col gap-3" inert={isDisabled}>
      <div
        ref={frameRef}
        className="relative mx-auto aspect-square w-full max-sm:max-w-[320px] overflow-hidden rounded-lg bg-muted"
      >
        {isSettled ? (
          <Cropper
            image={photoUrl}
            crop={crop}
            zoom={zoom}
            aspect={SQUARE_ASPECT}
            rotation={quarterTurns * QUARTER_TURN_DEGREES}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            cropShape="round"
            showGrid={false}
            objectFit="cover"
            keyboardStep={KEYBOARD_STEP_PX}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_area, areaPixels) => {
              onCropChange({ photoUrl, area: areaPixels, quarterTurns })
            }}
            mediaProps={{ alt: '', onError: onUnreadable }}
            cropperProps={{ role: 'group', 'aria-label': t('profile.photo.crop_area') }}
            classes={{
              cropAreaClassName:
                'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
            }}
          />
        ) : null}
      </div>
      <div className="mx-auto flex w-full max-sm:max-w-[320px] items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t('profile.photo.rotate_left')}
          onClick={() => {
            rotate(LEFT_TURN)
          }}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
        <label htmlFor={zoomId} className="sr-only">
          {t('profile.photo.zoom')}
        </label>
        <Minus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <input
          id={zoomId}
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={ZOOM_STEP}
          value={zoom}
          onChange={(event) => {
            setZoom(event.currentTarget.valueAsNumber)
          }}
          className="h-10 min-w-0 flex-1 cursor-pointer rounded-md accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
        <Plus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t('profile.photo.rotate_right')}
          onClick={() => {
            rotate(RIGHT_TURN)
          }}
        >
          <RotateCw aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

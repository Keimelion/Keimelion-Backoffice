import type { Area } from 'react-easy-crop'

const HALF_TURN_DEGREES = 180
const CROPPED_MIME_TYPE = 'image/jpeg'
const CROPPED_QUALITY = 0.9
const CROPPED_FILE_NAME = 'photo.jpg'
const TRANSPARENCY_FILL = 'white'

export interface PhotoCrop {
  photoUrl: string
  area: Area
  quarterTurns: number
}

export const QUARTER_TURN_DEGREES = 90

export async function cropPhoto(
  { photoUrl, area, quarterTurns }: PhotoCrop,
  maxWidthPx: number,
): Promise<File> {
  const image = new Image()
  image.src = photoUrl
  await image.decode()
  const width = Math.min(Math.round(area.width), maxWidthPx)
  const height = Math.round((width * area.height) / area.width)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context === null) throw new Error('Canvas is not available')
  context.fillStyle = TRANSPARENCY_FILL
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  const { naturalWidth, naturalHeight } = image
  const isSideways = quarterTurns % 2 === 1
  const turnedWidth = isSideways ? naturalHeight : naturalWidth
  const turnedHeight = isSideways ? naturalWidth : naturalHeight
  context.scale(width / area.width, height / area.height)
  context.translate(turnedWidth / 2 - area.x, turnedHeight / 2 - area.y)
  context.rotate((quarterTurns * QUARTER_TURN_DEGREES * Math.PI) / HALF_TURN_DEGREES)
  context.drawImage(image, -naturalWidth / 2, -naturalHeight / 2)
  return new File([await toBlob(canvas)], CROPPED_FILE_NAME, { type: CROPPED_MIME_TYPE })
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error('The photo could not be cropped'))
          return
        }
        resolve(blob)
      },
      CROPPED_MIME_TYPE,
      CROPPED_QUALITY,
    )
  })
}

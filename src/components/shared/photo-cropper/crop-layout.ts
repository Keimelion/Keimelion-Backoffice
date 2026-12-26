import type { MediaSize, Size } from 'react-easy-crop'

const UNCROPPED_LAYOUT: CropLayout = { cropSize: null, minZoom: 1 }

export interface CropLayout {
  cropSize: Size | null
  minZoom: number
}

export interface CropFrameMeasure {
  frameWidth: number
  mediaSize: MediaSize
}

interface CropLayoutInput {
  measure: CropFrameMeasure | null
  aspect: number
  frameShare: number
  isSideways: boolean
}

export function computeCropLayout({
  measure,
  aspect,
  frameShare,
  isSideways,
}: CropLayoutInput): CropLayout {
  if (measure === null) return UNCROPPED_LAYOUT
  const { frameWidth, mediaSize } = measure
  const width = frameWidth * frameShare
  const cropSize = { width, height: width / aspect }
  const turnedWidth = isSideways ? mediaSize.height : mediaSize.width
  const turnedHeight = isSideways ? mediaSize.width : mediaSize.height
  if (turnedWidth === 0 || turnedHeight === 0) return UNCROPPED_LAYOUT
  return {
    cropSize,
    minZoom: Math.max(cropSize.width / turnedWidth, cropSize.height / turnedHeight),
  }
}

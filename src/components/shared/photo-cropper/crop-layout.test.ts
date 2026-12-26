import { describe, expect, it } from 'vitest'
import { computeCropLayout } from './crop-layout'

const LANDSCAPE = { width: 400, height: 300, naturalWidth: 2400, naturalHeight: 1800 }

describe('computeCropLayout', () => {
  it('leaves a margin around the crop and zooms just enough to fill it', () => {
    const { cropSize, minZoom } = computeCropLayout({
      measure: { frameWidth: 400, mediaSize: LANDSCAPE },
      aspect: 1.5,
      frameShare: 0.75,
      isSideways: false,
    })

    expect(cropSize).toEqual({ width: 300, height: 200 })
    expect(minZoom).toBe(0.75)
  })

  it('still fills the crop once the photo is turned sideways', () => {
    const { minZoom } = computeCropLayout({
      measure: { frameWidth: 400, mediaSize: LANDSCAPE },
      aspect: 1.5,
      frameShare: 0.75,
      isSideways: true,
    })

    expect(LANDSCAPE.height * minZoom).toBeGreaterThanOrEqual(300)
    expect(LANDSCAPE.width * minZoom).toBeGreaterThanOrEqual(200)
  })

  it('waits for the photo to be measured', () => {
    expect(
      computeCropLayout({ measure: null, aspect: 1, frameShare: 1, isSideways: false }),
    ).toEqual({ cropSize: null, minZoom: 1 })
  })
})

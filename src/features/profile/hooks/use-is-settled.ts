'use client'

import { useEffect, useState } from 'react'

const SETTLED_TOLERANCE_PX = 0.5

export function useIsSettled(elementRef: React.RefObject<HTMLElement | null>): boolean {
  const [isSettled, setIsSettled] = useState(false)
  useEffect(() => {
    let previousTop: number | null = null
    const checkFrame = (): void => {
      const element = elementRef.current
      if (element === null) return
      const { top, width } = element.getBoundingClientRect()
      const isFullSize = Math.abs(width - element.offsetWidth) < SETTLED_TOLERANCE_PX
      if (isFullSize && previousTop === top) {
        setIsSettled(true)
        return
      }
      previousTop = top
      frameId = requestAnimationFrame(checkFrame)
    }
    let frameId = requestAnimationFrame(checkFrame)
    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [elementRef])
  return isSettled
}

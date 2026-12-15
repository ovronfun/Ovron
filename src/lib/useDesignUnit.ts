import { useEffect } from 'react'

const DESKTOP_FRAME = 1440
const MOBILE_FRAME = 390
const MOBILE_BREAKPOINT = 820

export function computeDesignUnit(viewportWidth: number): number {
  if (viewportWidth <= 0) {
    return 1
  }
  const frame = viewportWidth <= MOBILE_BREAKPOINT ? MOBILE_FRAME : DESKTOP_FRAME
  return viewportWidth / frame
}

export function useDesignUnit(): void {
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return
    }

    const root = document.documentElement
    let frameId = 0

    const update = () => {
      frameId = 0
      const unit = computeDesignUnit(root.clientWidth)
      root.style.setProperty('--u', `${unit}px`)
    }

    const onResize = () => {
      if (frameId !== 0) {
        return
      }
      frameId = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      window.removeEventListener('resize', onResize)
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId)
      }
    }
  }, [])
}

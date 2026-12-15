import { useEffect } from 'react'
import { prefersReducedMotion, subscribeReducedMotion } from '../lib/motion'

const ENTRANCE_EASING = 'cubic-bezier(0.2, 0.75, 0.2, 1)'

interface EntranceSpec {
  key: string
  from: Keyframe
  to: Keyframe
  delay: number
  duration: number
}

const ENTRANCE_SPECS: EntranceSpec[] = [
  {
    key: 'nav',
    from: { opacity: 0, transform: 'translateY(-14px)' },
    to: { opacity: 1, transform: 'none' },
    delay: 0,
    duration: 900,
  },
  {
    key: 'hero-line-1',
    from: { opacity: 0, transform: 'translateY(105%)' },
    to: { opacity: 1, transform: 'none' },
    delay: 250,
    duration: 1100,
  },
  {
    key: 'hero-line-2',
    from: { opacity: 0, transform: 'translateY(105%)' },
    to: { opacity: 1, transform: 'none' },
    delay: 370,
    duration: 1100,
  },
  {
    key: 'hero-sub',
    from: { opacity: 0, transform: 'translateY(12px)' },
    to: { opacity: 1, transform: 'none' },
    delay: 620,
    duration: 900,
  },
  {
    key: 'hero-buttons',
    from: { opacity: 0, transform: 'translateY(14px)' },
    to: { opacity: 1, transform: 'none' },
    delay: 740,
    duration: 900,
  },
  {
    key: 'hero-proof',
    from: { opacity: 0 },
    to: { opacity: 1 },
    delay: 860,
    duration: 900,
  },
  {
    key: 'hero-scroll',
    from: { opacity: 0, transform: 'translateY(40px) scale(0.96)' },
    to: { opacity: 1, transform: 'none' },
    delay: 880,
    duration: 1100,
  },
]

export function useHeroEntrance(): void {
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return
    }

    const root = document.documentElement
    const failsafeId = window.setTimeout(() => {
      root.classList.remove('anim')
    }, 3000)

    if (prefersReducedMotion()) {
      root.classList.remove('anim')
      window.clearTimeout(failsafeId)
      return
    }

    const animations: Animation[] = []
    for (const spec of ENTRANCE_SPECS) {
      const target = document.querySelector<HTMLElement>(`[data-in="${spec.key}"]`)
      if (target && typeof target.animate === 'function') {
        const anim = target.animate([spec.from, spec.to], {
          duration: spec.duration,
          delay: spec.delay,
          easing: ENTRANCE_EASING,
          fill: 'backwards',
        })
        animations.push(anim)
      }
    }

    const frameId = window.requestAnimationFrame(() => {
      root.classList.remove('anim')
    })

    const unsubReduced = subscribeReducedMotion((reduced) => {
      if (reduced) {
        root.classList.remove('anim')
        for (const anim of animations) {
          anim.cancel()
        }
      }
    })

    return () => {
      unsubReduced()
      window.clearTimeout(failsafeId)
      window.cancelAnimationFrame(frameId)
      for (const anim of animations) {
        anim.cancel()
      }
      root.classList.remove('anim')
    }
  }, [])
}

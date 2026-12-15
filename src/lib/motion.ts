import { useEffect, useState } from 'react'
import { clamp } from './math'

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1)
  return 1 - (1 - x) ** 3
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

export function damp(current: number, target: number, rate: number, dt: number): number {
  if (dt <= 0) {
    return current
  }
  return current + (target - current) * (1 - Math.exp(-rate * dt))
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function subscribeReducedMotion(listener: (reduced: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {}
  }
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  const handleChange = (event: MediaQueryListEvent) => listener(event.matches)
  mql.addEventListener('change', handleChange)
  return () => mql.removeEventListener('change', handleChange)
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => prefersReducedMotion())

  useEffect(() => {
    return subscribeReducedMotion(setReduced)
  }, [])

  return reduced
}

export function isLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  const cores = navigator.hardwareConcurrency ?? 8
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8
  return cores <= 4 || mem <= 4
}

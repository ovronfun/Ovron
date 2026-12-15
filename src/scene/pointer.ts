import { clamp } from '../lib/math'

export interface PointerState {
  u: number
  v: number
  tx: number
  ty: number
  inside: boolean
}

export const pointerState: PointerState = {
  u: 0.5,
  v: 0.5,
  tx: 0,
  ty: 0,
  inside: false,
}

let activeConsumers = 0

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerType === 'touch') {
    return
  }
  const width = window.innerWidth || 1
  const height = window.innerHeight || 1
  const u = clamp(event.clientX / width, 0, 1)
  const v = clamp(1 - event.clientY / height, 0, 1)

  pointerState.u = u
  pointerState.v = v
  pointerState.tx = u * 2 - 1
  pointerState.ty = v * 2 - 1
  pointerState.inside = true
}

function handlePointerLeave(): void {
  pointerState.inside = false
  pointerState.tx = 0
  pointerState.ty = 0
}

export function acquirePointer(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  if (activeConsumers === 0) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', handlePointerLeave)
    window.addEventListener('blur', handlePointerLeave)
  }
  activeConsumers += 1

  return () => {
    activeConsumers = Math.max(0, activeConsumers - 1)
    if (activeConsumers === 0) {
      window.removeEventListener('pointermove', handlePointerMove)
      document.documentElement.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('blur', handlePointerLeave)
      handlePointerLeave()
    }
  }
}

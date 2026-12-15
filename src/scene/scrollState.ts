export interface ScrollMetrics {
  y: number
  vel: number
  speedUp: number
}

export function stepScrollMetrics(prev: ScrollMetrics, nextY: number, dt: number): ScrollMetrics {
  const instant = dt > 0 ? (nextY - prev.y) / dt : 0
  const vel = prev.vel + (instant - prev.vel) * 0.1
  const speedUp = Math.min(Math.abs(vel) / 1800, 1.4)
  return { y: nextY, vel, speedUp }
}

export class ScrollTracker {
  private metrics: ScrollMetrics = {
    y: typeof window !== 'undefined' ? window.scrollY : 0,
    vel: 0,
    speedUp: 0,
  }

  reset(): void {
    this.metrics = {
      y: typeof window !== 'undefined' ? window.scrollY : 0,
      vel: 0,
      speedUp: 0,
    }
  }

  update(dt: number): ScrollMetrics {
    const nextY = typeof window !== 'undefined' ? window.scrollY : 0
    this.metrics = stepScrollMetrics(this.metrics, nextY, dt)
    return this.metrics
  }

  get current(): ScrollMetrics {
    return this.metrics
  }
}

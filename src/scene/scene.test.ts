import { describe, expect, it } from 'vitest'
import { getAppStaticPose, samplePoseAtScroll, type PoseKeyframe } from './poses'
import { stepScrollMetrics } from './scrollState'

const SAMPLE_KEYFRAMES: PoseKeyframe[] = [
  { id: 'hero', scroll: 0, x: 0.42, y: 0.08, s: 0.62, yaw: -0.35, pitch: 0.18, roll: 0 },
  { id: 'statement', scroll: 1000, x: -0.62, y: -0.55, s: 0.34, yaw: 0.6, pitch: -0.2, roll: 0.1 },
  { id: 'end', scroll: 2000, x: 0, y: 0.58, s: 0.3, yaw: 0, pitch: 0, roll: 0 },
]

describe('scene choreography and scroll metrics', () => {
  it('interpolates smoothly between keyframes and clamps at boundaries', () => {
    const start = samplePoseAtScroll(SAMPLE_KEYFRAMES, -50)
    expect(start.x).toBe(0.42)

    const mid = samplePoseAtScroll(SAMPLE_KEYFRAMES, 500)
    expect(mid.x).toBeCloseTo(-0.1, 6)
    expect(mid.s).toBeCloseTo(0.48, 6)

    const end = samplePoseAtScroll(SAMPLE_KEYFRAMES, 2600)
    expect(end.y).toBe(0.58)
    expect(end.yaw).toBe(0)
  })

  it('provides phone and desktop static poses for app routes', () => {
    expect(getAppStaticPose(1440).s).toBe(0.22)
    expect(getAppStaticPose(390).s).toBe(0.18)
  })

  it('smooths scroll velocity and clamps speedUp factor', () => {
    const initial = { y: 0, vel: 0, speedUp: 0 }
    const stepped = stepScrollMetrics(initial, 180, 0.01)
    expect(stepped.y).toBe(180)
    expect(stepped.vel).toBeCloseTo(1800, 5)
    expect(stepped.speedUp).toBeCloseTo(1, 5)

    const capped = stepScrollMetrics({ y: 0, vel: 40000, speedUp: 1.4 }, 1000, 0.01)
    expect(capped.speedUp).toBe(1.4)
  })
})

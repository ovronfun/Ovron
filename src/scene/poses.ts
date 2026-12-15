import { lerp } from '../lib/math'
import { easeInOutCubic } from '../lib/motion'

export interface StarPose {
  x: number
  y: number
  s: number
  yaw: number
  pitch: number
  roll: number
}

export interface PoseKeyframe extends StarPose {
  id: 'hero' | 'statement' | 'console' | 'modules' | 'uses' | 'end'
  scroll: number
}

const DESKTOP_BASE: Record<PoseKeyframe['id'], StarPose> = {
  hero: { x: 0.42, y: 0.08, s: 0.62, yaw: -0.35, pitch: 0.18, roll: 0.0 },
  statement: { x: -0.62, y: -0.55, s: 0.34, yaw: 0.6, pitch: -0.2, roll: 0.1 },
  console: { x: 0.56, y: -0.48, s: 0.36, yaw: -0.5, pitch: 0.25, roll: -0.08 },
  modules: { x: 0.48, y: -0.72, s: 0.4, yaw: 0.9, pitch: -0.1, roll: 0.05 },
  uses: { x: -0.55, y: -0.5, s: 0.42, yaw: 2.6, pitch: 0.1, roll: -0.05 },
  end: { x: 0.0, y: 0.58, s: 0.3, yaw: 0.0, pitch: 0.0, roll: 0.0 },
}

const PHONE_OVERRIDES: Record<PoseKeyframe['id'], Pick<StarPose, 'x' | 'y' | 's'>> = {
  hero: { x: 0.1, y: 0.4, s: 0.42 },
  statement: { x: 0.42, y: -0.72, s: 0.26 },
  console: { x: -0.35, y: -0.74, s: 0.26 },
  modules: { x: 0.38, y: -0.74, s: 0.26 },
  uses: { x: -0.3, y: -0.76, s: 0.28 },
  end: { x: 0.0, y: 0.62, s: 0.24 },
}

export const APP_STATIC_POSE_DESKTOP: StarPose = {
  x: 0.72,
  y: -0.64,
  s: 0.22,
  yaw: -0.35,
  pitch: 0.14,
  roll: 0.0,
}

export const APP_STATIC_POSE_PHONE: StarPose = {
  x: 0.62,
  y: -0.74,
  s: 0.18,
  yaw: -0.35,
  pitch: 0.14,
  roll: 0.0,
}

export function getAppStaticPose(viewportWidth: number): StarPose {
  return viewportWidth <= 820 ? APP_STATIC_POSE_PHONE : APP_STATIC_POSE_DESKTOP
}

function getPoseValues(id: PoseKeyframe['id'], isPhone: boolean): StarPose {
  const base = DESKTOP_BASE[id]
  if (!isPhone) {
    return base
  }
  const mobile = PHONE_OVERRIDES[id]
  return {
    ...base,
    x: mobile.x,
    y: mobile.y,
    s: mobile.s,
  }
}

export function measurePoseKeyframes(
  viewportWidth: number,
  viewportHeight: number,
): PoseKeyframe[] {
  const isPhone = viewportWidth <= 820
  const scrollY = window.scrollY
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight)

  const measureSection = (id: string): { top: number; height: number } | null => {
    const element = document.getElementById(id)
    if (!element) {
      return null
    }
    const rect = element.getBoundingClientRect()
    return { top: rect.top + scrollY, height: rect.height }
  }

  const statement = measureSection('statement')
  const consoleSec = measureSection('console')
  const modules = measureSection('modules')
  const uses = measureSection('uses')
  const end = measureSection('end')

  const rawScrolls: Record<PoseKeyframe['id'], number> = {
    hero: 0,
    statement: statement ? statement.top + 0.2 * viewportHeight : viewportHeight,
    console: consoleSec
      ? consoleSec.top + consoleSec.height * 0.5 - 0.5 * viewportHeight
      : viewportHeight * 2,
    modules: modules ? modules.top + 0.3 * viewportHeight : viewportHeight * 3,
    uses: uses ? uses.top + 0.3 * viewportHeight : viewportHeight * 4,
    end: end ? Math.min(end.top, maxScroll) : maxScroll,
  }

  const order: PoseKeyframe['id'][] = ['hero', 'statement', 'console', 'modules', 'uses', 'end']
  const result: PoseKeyframe[] = []
  let previousScroll = 0

  for (const id of order) {
    const scroll = Math.max(previousScroll, rawScrolls[id])
    previousScroll = scroll
    result.push({
      id,
      scroll,
      ...getPoseValues(id, isPhone),
    })
  }

  return result
}

export function samplePoseAtScroll(keyframes: PoseKeyframe[], scrollY: number): StarPose {
  const first = keyframes[0]
  if (!first) {
    return DESKTOP_BASE.hero
  }
  const last = keyframes[keyframes.length - 1] ?? first

  if (scrollY <= first.scroll) {
    return first
  }
  if (scrollY >= last.scroll) {
    return last
  }

  for (let i = 0; i < keyframes.length - 1; i += 1) {
    const a = keyframes[i]
    const b = keyframes[i + 1]
    if (!a || !b) {
      continue
    }
    if (scrollY <= b.scroll) {
      const span = b.scroll - a.scroll
      const t = span > 0 ? easeInOutCubic((scrollY - a.scroll) / span) : 1
      return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        s: lerp(a.s, b.s, t),
        yaw: lerp(a.yaw, b.yaw, t),
        pitch: lerp(a.pitch, b.pitch, t),
        roll: lerp(a.roll, b.roll, t),
      }
    }
  }

  return last
}

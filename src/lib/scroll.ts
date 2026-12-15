import { clamp } from './math'

export function scrollProgress(scrollY: number, startY: number, endY: number): number {
  if (endY <= startY) {
    return scrollY >= endY ? 1 : 0
  }
  return clamp((scrollY - startY) / (endY - startY), 0, 1)
}

export function documentScrollRatio(
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const maxScroll = scrollHeight - viewportHeight
  if (maxScroll <= 0) {
    return 0
  }
  return clamp(scrollY / maxScroll, 0, 1)
}

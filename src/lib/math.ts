export function clamp(value: number, min: number, max: number): number {
  if (min > max) {
    return clamp(value, max, min)
  }
  return Math.min(Math.max(value, min), max)
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t
}

export function inverseLerp(start: number, end: number, value: number): number {
  if (start === end) {
    return 0
  }
  return clamp((value - start) / (end - start), 0, 1)
}

export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return lerp(outMin, outMax, inverseLerp(inMin, inMax, value))
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = inverseLerp(edge0, edge1, x)
  return t * t * (3 - 2 * t)
}

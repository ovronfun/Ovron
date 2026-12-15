export interface Point2D {
  x: number
  y: number
}

export function generateSeries(
  count: number,
  seed: number,
  base: number,
  amp: number,
  trend: number,
): number[] {
  if (count <= 0) {
    return []
  }

  let s = seed
  const out: number[] = []
  const denom = count > 1 ? count - 1 : 1

  for (let i = 0; i < count; i += 1) {
    s = (s * 9301 + 49297) % 233280
    const r = s / 233280
    const value =
      base + (trend * i) / denom + Math.sin(i * 0.9 + seed) * amp * 0.5 + (r - 0.5) * amp
    out.push(value)
  }

  return out
}

export function buildSmoothLinePath(points: Point2D[]): string {
  const first = points[0]
  if (!first) {
    return ''
  }

  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]
    const curr = points[i]
    if (!prev || !curr) {
      continue
    }
    const midX = (prev.x + curr.x) * 0.5
    d += ` C ${midX.toFixed(2)} ${prev.y.toFixed(2)} ${midX.toFixed(2)} ${curr.y.toFixed(2)} ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`
  }
  return d
}

export function buildSmoothAreaPath(points: Point2D[], baselineY: number): string {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) {
    return ''
  }

  return `${buildSmoothLinePath(points)} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
}

export function normalizeSeriesPoints(
  values: number[],
  width: number,
  topPad: number,
  plotHeight: number,
): Point2D[] {
  if (values.length === 0) {
    return []
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min
  const denom = values.length > 1 ? values.length - 1 : 1

  return values.map((v, i) => {
    const norm = span === 0 ? 0.5 : (v - min) / span
    return {
      x: (i * width) / denom,
      y: topPad + plotHeight - norm * plotHeight,
    }
  })
}

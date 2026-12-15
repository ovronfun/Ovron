import { describe, expect, it } from 'vitest'
import {
  buildSmoothAreaPath,
  buildSmoothLinePath,
  generateSeries,
  normalizeSeriesPoints,
} from './series'

describe('deterministic chart series helpers', () => {
  it('generates reproducible seeded series', () => {
    const a = generateSeries(14, 3, 4, 3, 5)
    const b = generateSeries(14, 3, 4, 3, 5)
    expect(a).toHaveLength(14)
    expect(a).toEqual(b)
    expect(generateSeries(0, 3, 4, 3, 5)).toEqual([])
  })

  it('normalizes points and builds smooth SVG cubic paths', () => {
    const pts = normalizeSeriesPoints([10, 20, 30], 200, 4, 24)
    expect(pts).toEqual([
      { x: 0, y: 28 },
      { x: 100, y: 16 },
      { x: 200, y: 4 },
    ])

    const line = buildSmoothLinePath(pts)
    expect(line).toContain('M 0.00 28.00')
    expect(line).toContain('C 50.00 28.00 50.00 16.00 100.00 16.00')

    const area = buildSmoothAreaPath(pts, 30)
    expect(area.endsWith('L 200.00 30.00 L 0.00 30.00 Z')).toBe(true)
  })
})

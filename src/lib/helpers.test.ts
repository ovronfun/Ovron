import { describe, expect, it } from 'vitest'
import { formatBigIntUnits, truncateAddress } from './format'
import { clamp, inverseLerp, lerp, remap, smoothstep } from './math'
import { damp, easeInOutCubic, easeOutCubic } from './motion'
import { documentScrollRatio, scrollProgress } from './scroll'
import { computeDesignUnit } from './useDesignUnit'

describe('math helpers', () => {
  it('clamps values within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-2, 0, 10)).toBe(0)
    expect(clamp(14, 0, 10)).toBe(10)
    expect(clamp(5, 10, 0)).toBe(5)
  })

  it('interpolates and remaps ranges', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5)
    expect(inverseLerp(10, 20, 15)).toBe(0.5)
    expect(inverseLerp(10, 10, 15)).toBe(0)
    expect(remap(50, 0, 100, 0, 10)).toBe(5)
    expect(smoothstep(0, 1, 0.5)).toBe(0.5)
  })
})

describe('format helpers', () => {
  it('truncates long addresses and preserves short ones', () => {
    expect(truncateAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe('0x1234...5678')
    expect(truncateAddress('0xf76792a1B4d0E23c84E918fA24c945Ca', 6, 4, '…')).toBe('0xf767…45Ca')
    expect(truncateAddress('short')).toBe('short')
  })

  it('formats bigint token units cleanly', () => {
    expect(formatBigIntUnits(400000000000000n, 18)).toBe('0.0004')
    expect(formatBigIntUnits(5000000n, 9)).toBe('0.005')
    expect(formatBigIntUnits(100000n, 6)).toBe('0.1')
    expect(formatBigIntUnits(2000000n, 6)).toBe('2')
  })
})

describe('scroll, motion, and design unit helpers', () => {
  it('computes scroll progress within range', () => {
    expect(scrollProgress(150, 100, 200)).toBe(0.5)
    expect(scrollProgress(50, 100, 200)).toBe(0)
    expect(scrollProgress(250, 100, 200)).toBe(1)
    expect(documentScrollRatio(500, 1500, 500)).toBe(0.5)
    expect(documentScrollRatio(100, 500, 500)).toBe(0)
  })

  it('computes cubic easing and exponential damping', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(0.5)).toBe(0.5)
    expect(easeInOutCubic(1)).toBe(1)
    expect(damp(0, 10, 5, 0)).toBe(0)
    expect(damp(0, 10, 5, 0.2)).toBeCloseTo(10 * (1 - Math.exp(-1)), 6)
  })

  it('computes design unit for desktop and mobile frames', () => {
    expect(computeDesignUnit(1440)).toBe(1)
    expect(computeDesignUnit(820)).toBeCloseTo(820 / 390, 6)
    expect(computeDesignUnit(390)).toBe(1)
  })
})

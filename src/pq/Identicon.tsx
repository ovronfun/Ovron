import { useMemo } from 'react'
import { computeFingerprintBytes } from './commitment'

const PALETTE = ['#ee6e57', '#f6ae8e', '#cee0ba'] as const

export interface IdenticonProps {
  publicKey: Uint8Array
  size?: number
}

export function Identicon({ publicKey, size = 44 }: IdenticonProps) {
  const cells = useMemo(() => {
    const bytes = computeFingerprintBytes(publicKey)
    const out: Array<{ x: number; y: number; color: string }> = []

    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const byte = bytes[(row * 3 + col) % bytes.length] ?? 0
        const active = (byte & 1) === 1 || ((byte >> 2) & 1) === 1
        if (!active) {
          continue
        }
        const color = PALETTE[byte % PALETTE.length] ?? '#ee6e57'
        out.push({ x: col, y: row, color })
        if (col !== 2) {
          out.push({ x: 4 - col, y: row, color })
        }
      }
    }
    return out
  }, [publicKey])

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 5 5"
      aria-label="Post-quantum key identicon"
      style={{
        borderRadius: '8px',
        background: 'rgba(15, 17, 24, 0.85)',
        border: '1px solid var(--line)',
        flexShrink: 0,
      }}
    >
      {cells.map((cell, i) => (
        <rect
          key={`${cell.x}-${cell.y}-${i}`}
          x={cell.x + 0.12}
          y={cell.y + 0.12}
          width="0.76"
          height="0.76"
          rx="0.16"
          fill={cell.color}
        />
      ))}
    </svg>
  )
}

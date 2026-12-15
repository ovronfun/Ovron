import { useState } from 'react'
import styles from './WalletIcon.module.css'

export interface WalletIconProps {
  name: string
  runtimeIcon?: string
  fallbackFile?: string
  sizeU?: number
  className?: string
}

export function WalletIcon({
  name,
  runtimeIcon,
  fallbackFile,
  sizeU = 32,
  className,
}: WalletIconProps) {
  const candidates: string[] = []
  if (runtimeIcon) {
    candidates.push(runtimeIcon)
  }
  if (fallbackFile) {
    candidates.push(`/wallets/${fallbackFile}`)
  }

  const candidateKey = candidates.join('|')
  const [failedState, setFailedState] = useState<{ key: string; index: number }>({
    key: candidateKey,
    index: 0,
  })
  const failedIndex = failedState.key === candidateKey ? failedState.index : 0
  const src = candidates[failedIndex]

  const initial = name.trim().charAt(0).toUpperCase() || 'W'
  const dimension = `calc(${sizeU} * var(--u))`

  return (
    <span
      className={[styles.frame, className ?? ''].filter(Boolean).join(' ')}
      style={{ width: dimension, height: dimension }}
    >
      {src ? (
        <img
          className={styles.image}
          src={src}
          alt={`${name} logo`}
          width={sizeU}
          height={sizeU}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedState({ key: candidateKey, index: failedIndex + 1 })}
        />
      ) : (
        <span className={styles.fallback} aria-label={`${name} logo`}>
          {initial}
        </span>
      )}
    </span>
  )
}

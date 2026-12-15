import type { ReactNode } from 'react'
import styles from './Typography.module.css'

export interface SerifAccentProps {
  children: ReactNode
  className?: string
}

export function SerifAccent({ children, className }: SerifAccentProps) {
  return <em className={[styles.serif, className ?? ''].filter(Boolean).join(' ')}>{children}</em>
}

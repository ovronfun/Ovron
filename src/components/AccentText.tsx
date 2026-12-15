import type { ReactNode } from 'react'
import styles from './Typography.module.css'

export interface TextSpanProps {
  children: ReactNode
  className?: string
}

export function AccentText({ children, className }: TextSpanProps) {
  return (
    <span className={[styles.accent, className ?? ''].filter(Boolean).join(' ')}>{children}</span>
  )
}

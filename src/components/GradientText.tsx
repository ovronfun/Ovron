import type { ReactNode } from 'react'
import styles from './Typography.module.css'

export interface GradientTextProps {
  children: ReactNode
  className?: string
}

export function GradientText({ children, className }: GradientTextProps) {
  return (
    <span className={[styles.gradient, className ?? ''].filter(Boolean).join(' ')}>{children}</span>
  )
}

import type { ReactNode } from 'react'
import styles from './Chip.module.css'

export type ChipVariant = 'default' | 'up' | 'down' | 'live' | 'warn'

export interface ChipProps {
  variant?: ChipVariant
  children: ReactNode
  className?: string
}

export function Chip({ variant = 'default', children, className }: ChipProps) {
  const variantClass = variant === 'default' ? '' : styles[variant]
  const classes = [styles.chip, variantClass, className ?? ''].filter(Boolean).join(' ')

  return (
    <span className={classes}>
      {variant === 'live' ? <span className={styles.liveDot} aria-hidden="true" /> : null}
      <span>{children}</span>
    </span>
  )
}

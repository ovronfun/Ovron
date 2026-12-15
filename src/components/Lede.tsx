import type { ReactNode } from 'react'
import styles from './Typography.module.css'

export interface LedeProps {
  children: ReactNode
  className?: string
}

export function Lede({ children, className }: LedeProps) {
  return <p className={[styles.lede, className ?? ''].filter(Boolean).join(' ')}>{children}</p>
}

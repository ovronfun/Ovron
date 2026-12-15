import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './ArrowLink.module.css'

export interface ArrowLinkProps {
  children: ReactNode
  to?: string
  href?: string
  onClick?: () => void
  className?: string
  external?: boolean
}

function ArrowGlyph() {
  return (
    <svg className={styles.arrow} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2 8 h11 M9 4 l4 4 -4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ArrowLink({
  children,
  to,
  href,
  onClick,
  className,
  external = false,
}: ArrowLinkProps) {
  const classes = [styles.link, className ?? ''].filter(Boolean).join(' ')

  if (to !== undefined) {
    return (
      <Link className={classes} to={to} onClick={onClick}>
        <span>{children}</span>
        <ArrowGlyph />
      </Link>
    )
  }

  if (href !== undefined) {
    return (
      <a
        className={classes}
        href={href}
        onClick={onClick}
        target={external ? '_blank' : undefined}
        rel={external ? 'noreferrer noopener' : undefined}
      >
        <span>{children}</span>
        <ArrowGlyph />
      </a>
    )
  }

  return (
    <button type="button" className={classes} onClick={onClick}>
      <span>{children}</span>
      <ArrowGlyph />
    </button>
  )
}

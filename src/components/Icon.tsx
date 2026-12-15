import type { ReactNode } from 'react'
import styles from './Icon.module.css'

export type IconName =
  | 'radar'
  | 'shield-key'
  | 'anchor'
  | 'graph-nodes'
  | 'lock'
  | 'wallet'
  | 'link'
  | 'copy'
  | 'check'
  | 'alert'
  | 'external'
  | 'chevron-down'
  | 'close'
  | 'menu'
  | 'building'
  | 'code'
  | 'eye'
  | 'layers'
  | 'search'

export interface IconProps {
  name: IconName
  label?: string
  className?: string
}

const ICON_PATHS: Record<IconName, ReactNode> = {
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
      <path d="M12 12 L18.4 5.6" />
    </>
  ),
  'shield-key': (
    <>
      <path d="M12 3 L19 6 V11.5 C19 16 16 19.5 12 21 C8 19.5 5 16 5 11.5 V6 Z" />
      <circle cx="12" cy="10.5" r="2" />
      <path d="M12 12.5 V16.5 M12 15 H14" />
    </>
  ),
  anchor: (
    <>
      <circle cx="12" cy="5.5" r="2" />
      <path d="M12 7.5 V20 M8.5 10.5 H15.5 M5.5 13.5 C5.5 17.5 8.3 20 12 20 C15.7 20 18.5 17.5 18.5 13.5" />
    </>
  ),
  'graph-nodes': (
    <>
      <circle cx="6" cy="7" r="2.2" />
      <circle cx="18" cy="7" r="2.2" />
      <circle cx="12" cy="17.5" r="2.2" />
      <path d="M8.1 7.6 L15.9 7.6 M7.2 8.9 L10.8 15.6 M16.8 8.9 L13.2 15.6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5 V7.5 C8 5.3 9.8 3.5 12 3.5 C14.2 3.5 16 5.3 16 7.5 V10.5" />
      <path d="M12 14.5 V16.5" />
    </>
  ),
  wallet: (
    <>
      <rect x="3.5" y="6" width="17" height="13" rx="2.5" />
      <path d="M3.5 9.5 H20.5" />
      <path d="M15.5 13.5 H20.5 V16.5 H15.5 C14.7 16.5 14 15.8 14 15 C14 14.2 14.7 13.5 15.5 13.5 Z" />
    </>
  ),
  link: (
    <>
      <path d="M9.5 14.5 L14.5 9.5" />
      <path d="M11 6.5 L13.2 4.3 C15 2.5 17.9 2.5 19.7 4.3 C21.5 6.1 21.5 9 19.7 10.8 L17.5 13" />
      <path d="M13 17.5 L10.8 19.7 C9 21.5 6.1 21.5 4.3 19.7 C2.5 17.9 2.5 15 4.3 13.2 L6.5 11" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15 H4.5 C3.7 15 3 14.3 3 13.5 V4.5 C3 3.7 3.7 3 4.5 3 H13.5 C14.3 3 15 3.7 15 4.5 V5" />
    </>
  ),
  check: <path d="M5 12.5 L9.5 17 L19 7.5" />,
  alert: (
    <>
      <path d="M12 4 L21 19.5 H3 Z" />
      <path d="M12 10 V14 M12 16.8 V17" />
    </>
  ),
  external: (
    <>
      <path d="M14 4 H20 V10 M20 4 L11 13" />
      <path d="M18 13.5 V18.5 C18 19.3 17.3 20 16.5 20 H5.5 C4.7 20 4 19.3 4 18.5 V7.5 C4 6.7 4.7 6 5.5 6 H10.5" />
    </>
  ),
  'chevron-down': <path d="M6 9 L12 15 L18 9" />,
  close: <path d="M6 6 L18 18 M18 6 L6 18" />,
  menu: <path d="M4 7 H20 M4 12 H20 M4 17 H20" />,
  building: (
    <>
      <path d="M3.5 20 H20.5 M5 20 V9 L12 4 L19 9 V20" />
      <path d="M9 20 V15.5 H15 V20 M9.5 10.5 H10.5 M13.5 10.5 H14.5" />
    </>
  ),
  code: <path d="M8.5 7 L3.5 12 L8.5 17 M15.5 7 L20.5 12 L15.5 17 M13.5 5 L10.5 19" />,
  eye: (
    <>
      <path d="M2.5 12 C5 7.5 8.2 5.5 12 5.5 C15.8 5.5 19 7.5 21.5 12 C19 16.5 15.8 18.5 12 18.5 C8.2 18.5 5 16.5 2.5 12 Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  layers: (
    <>
      <path d="M12 4 L21 8.5 L12 13 L3 8.5 Z" />
      <path d="M3 12.5 L12 17 L21 12.5" />
      <path d="M3 16.5 L12 21 L21 16.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16 L20.5 20.5" />
    </>
  ),
}

export function Icon({ name, label, className }: IconProps) {
  const classes = [styles.box, className ?? ''].filter(Boolean).join(' ')

  return (
    <span
      className={classes}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg
        className={styles.svg}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICON_PATHS[name]}
      </svg>
    </span>
  )
}

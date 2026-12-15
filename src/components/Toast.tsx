import { useEffect, useRef, useState } from 'react'
import { Glass } from './Glass'
import { Icon, type IconName } from './Icon'
import { useToastStore, type ToastItem, type ToastType } from './toastStore'
import styles from './Toast.module.css'

const TOAST_TTL_MS = 6000

const ICON_BY_TYPE: Record<ToastType, { icon: IconName; className: string }> = {
  success: { icon: 'check', className: styles.iconSuccess ?? '' },
  error: { icon: 'alert', className: styles.iconError ?? '' },
  info: { icon: 'radar', className: styles.iconInfo ?? '' },
}

interface ToastCardProps {
  item: ToastItem
  onDismiss: (id: string) => void
}

function ToastCard({ item, onDismiss }: ToastCardProps) {
  const [paused, setPaused] = useState(false)
  const remainingRef = useRef(TOAST_TTL_MS)
  const startedAtRef = useRef(0)

  useEffect(() => {
    if (paused) {
      return
    }
    startedAtRef.current = Date.now()
    const timeoutId = window.setTimeout(() => {
      onDismiss(item.id)
    }, remainingRef.current)

    return () => {
      window.clearTimeout(timeoutId)
      const elapsed = Date.now() - startedAtRef.current
      remainingRef.current = Math.max(0, remainingRef.current - elapsed)
    }
  }, [item.id, onDismiss, paused])

  const meta = ICON_BY_TYPE[item.type]

  return (
    <Glass
      className={styles.toast}
      role={item.type === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={meta.className}>
        <Icon name={meta.icon} />
      </span>
      <div className={styles.body}>
        <span>{item.message}</span>
        {item.explorerUrl ? (
          <a
            className={styles.explorerLink}
            href={item.explorerUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span>{item.explorerLabel ?? 'View on explorer'}</span>
            <Icon name="external" />
          </a>
        ) : null}
      </div>
      <button
        type="button"
        className={styles.dismiss}
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
      >
        <Icon name="close" />
      </button>
    </Glass>
  )
}

export function ToastViewport() {
  const items = useToastStore((state) => state.items)
  const dismiss = useToastStore((state) => state.dismiss)

  if (items.length === 0) {
    return null
  }

  return (
    <div className={styles.viewport} aria-live="polite" aria-label="Notifications">
      {items.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>
  )
}

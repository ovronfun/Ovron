import { useEffect, useRef, useState } from 'react'
import { truncateAddress } from '../lib/format'
import { Icon } from './Icon'
import styles from './AddressPill.module.css'

const COPY_FEEDBACK_MS = 1400

export interface AddressPillProps {
  address: string
  head?: number
  tail?: number
  className?: string
}

export function AddressPill({ address, head = 6, tail = 4, className }: AddressPillProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(address)
      setCopied(true)
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false)
      }, COPY_FEEDBACK_MS)
    } catch {
      setCopied(false)
    }
  }

  return (
    <span className={[styles.pill, className ?? ''].filter(Boolean).join(' ')} title={address}>
      <span>{truncateAddress(address, head, tail, '…')}</span>
      <button
        type="button"
        className={[styles.copyButton, copied ? styles.copied : ''].filter(Boolean).join(' ')}
        onClick={() => void handleCopy()}
        aria-label={copied ? 'Copied address' : 'Copy address'}
      >
        <Icon name={copied ? 'check' : 'copy'} />
      </button>
    </span>
  )
}

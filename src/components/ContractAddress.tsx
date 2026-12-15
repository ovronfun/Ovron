import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import styles from './ContractAddress.module.css'

export const CONTRACT_ADDRESS = '0xa468c4ebf686e81ab96a23811acb20c9d49a30b4'

const COPY_FEEDBACK_MS = 1400

export interface ContractAddressProps {
  /** Show the full address instead of a shortened one. */
  full?: boolean
  className?: string
}

export function ContractAddress({ full = false, className }: ContractAddressProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(CONTRACT_ADDRESS)
      setCopied(true)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), COPY_FEEDBACK_MS)
    } catch {
      setCopied(false)
    }
  }

  const shown = full
    ? CONTRACT_ADDRESS
    : `${CONTRACT_ADDRESS.slice(0, 6)}…${CONTRACT_ADDRESS.slice(-4)}`

  return (
    <span
      className={[styles.ca, className ?? ''].filter(Boolean).join(' ')}
      title={CONTRACT_ADDRESS}
    >
      <span className={styles.label}>CA:</span>
      <span className={styles.value}>{shown}</span>
      <button
        type="button"
        className={[styles.copy, copied ? styles.copied : ''].filter(Boolean).join(' ')}
        onClick={() => void handleCopy()}
        aria-label={copied ? 'Copied contract address' : 'Copy contract address'}
      >
        <Icon name={copied ? 'check' : 'copy'} />
      </button>
    </span>
  )
}

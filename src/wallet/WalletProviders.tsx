import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { safeStorage } from './storage'
import { useWalletStore } from './store'
import { STORAGE_KEYS } from './types'

const LazyWalletRuntime = lazy(() =>
  import('./WalletRuntime').then((mod) => ({ default: mod.WalletRuntime })),
)

export interface WalletProvidersProps {
  children: ReactNode
}

function hasSavedWallet(): boolean {
  return Boolean(
    safeStorage.get(STORAGE_KEYS.evm) ||
    safeStorage.get(STORAGE_KEYS.solana) ||
    safeStorage.get(STORAGE_KEYS.cosmos),
  )
}

export function WalletProviders({ children }: WalletProvidersProps) {
  const modalOpen = useWalletStore((s) => s.modalOpen)
  const location = useLocation()
  const needsImmediate = modalOpen || location.pathname.startsWith('/app') || hasSavedWallet()
  const [activated, setActivated] = useState(needsImmediate)

  useEffect(() => {
    if (!needsImmediate || activated) return
    let active = true
    void Promise.resolve().then(() => {
      if (active) setActivated(true)
    })
    return () => {
      active = false
    }
  }, [activated, needsImmediate])

  if (!activated) {
    return <>{children}</>
  }

  return (
    <Suspense fallback={children}>
      <LazyWalletRuntime>{children}</LazyWalletRuntime>
    </Suspense>
  )
}

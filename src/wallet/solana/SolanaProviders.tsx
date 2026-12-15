import type { WalletError } from '@solana/wallet-adapter-base'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { clusterApiUrl } from '@solana/web3.js'
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { createTimedRpcFetch, READ_TIMEOUT_MS } from '../../chain/rpc'
import { useToastStore } from '../../components/toastStore'
import { env } from '../../config/env'
import { toUserMessage } from '../errors'
import { safeStorage } from '../storage'
import { useWalletStore } from '../store'
import { STORAGE_KEYS } from '../types'
import { SolanaBridge } from './SolanaBridge'

export interface SolanaProvidersProps {
  children: ReactNode
}

export function SolanaProviders({ children }: SolanaProvidersProps) {
  const endpoint = useMemo(() => env.solanaRpc ?? clusterApiUrl('mainnet-beta'), [])
  const wallets = useMemo(() => [], [])
  const shouldAutoConnect = useMemo(() => Boolean(safeStorage.get(STORAGE_KEYS.solana)), [])
  const warnedRef = useRef(false)

  useEffect(() => {
    if (
      !env.solanaRpc &&
      import.meta.env.DEV &&
      import.meta.env.MODE !== 'test' &&
      !warnedRef.current
    ) {
      warnedRef.current = true
      useToastStore.getState().push({
        type: 'info',
        message: 'VITE_SOLANA_RPC is unset; falling back to rate-limited public mainnet-beta RPC.',
      })
    }
  }, [])

  const handleError = useCallback((error: WalletError) => {
    if (error.name === 'WalletNotSelectedError') {
      return
    }
    const msg = toUserMessage(error, 'solana')
    useWalletStore.getState().setEcosystemState('solana', { status: 'error', error: msg })
    useToastStore.getState().push({ type: 'error', message: msg })
  }, [])

  const connectionConfig = useMemo(
    () => ({
      commitment: 'confirmed' as const,
      fetch: createTimedRpcFetch('Solana RPC', READ_TIMEOUT_MS),
    }),
    [],
  )

  return (
    <ConnectionProvider endpoint={endpoint} config={connectionConfig}>
      <WalletProvider wallets={wallets} autoConnect={shouldAutoConnect} onError={handleError}>
        <SolanaBridge />
        {children}
      </WalletProvider>
    </ConnectionProvider>
  )
}

import { WalletReadyState, type WalletName } from '@solana/wallet-adapter-base'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import { useEffect, useRef } from 'react'
import { useToastStore } from '../../components/toastStore'
import { formatBigIntUnits } from '../../lib/format'
import { toUserMessage } from '../errors'
import { safeStorage } from '../storage'
import { registerDisconnectHandler, useWalletStore } from '../store'
import { STORAGE_KEYS } from '../types'
import { useSolanaRegistry } from './solanaRegistry'

export function SolanaBridge() {
  const { connection } = useConnection()
  const { wallets, wallet, publicKey, connected, connecting, select, connect, disconnect } =
    useWallet()

  const pendingNameRef = useRef<WalletName | null>(null)
  const connectingNameRef = useRef<string | null>(null)

  useEffect(() => {
    const mapped = wallets.map((entry) => ({
      name: entry.adapter.name,
      icon: entry.adapter.icon,
      readyState: entry.readyState,
      installed:
        entry.readyState === WalletReadyState.Installed ||
        entry.readyState === WalletReadyState.Loadable,
    }))
    useSolanaRegistry.getState().setWallets(mapped)
  }, [wallets])

  useEffect(() => {
    useSolanaRegistry.getState().setActions({
      connectWallet: (name: WalletName) => {
        pendingNameRef.current = name
        connectingNameRef.current = name
        useWalletStore.getState().setEcosystemState('solana', {
          status: 'connecting',
          walletName: name,
        })
        select(name)
      },
      disconnectWallet: async () => {
        pendingNameRef.current = null
        connectingNameRef.current = null
        safeStorage.remove(STORAGE_KEYS.solana)
        await disconnect()
      },
      fetchBalance: async (address: string) => {
        try {
          const lamports = await connection.getBalance(new PublicKey(address))
          return formatBigIntUnits(BigInt(lamports), 9, 4)
        } catch {
          return null
        }
      },
    })

    const unregister = registerDisconnectHandler('solana', async () => {
      pendingNameRef.current = null
      connectingNameRef.current = null
      safeStorage.remove(STORAGE_KEYS.solana)
      await disconnect()
    })

    return () => {
      unregister()
      useSolanaRegistry.getState().setActions(null)
    }
  }, [connection, disconnect, select])

  // Wait until wallet selection commits before calling connect() to prevent WalletNotSelectedError.
  useEffect(() => {
    const pendingName = pendingNameRef.current
    if (!pendingName || wallet?.adapter.name !== pendingName) {
      return
    }
    pendingNameRef.current = null

    void connect().catch((error: unknown) => {
      if (error instanceof Error && error.name === 'WalletNotSelectedError') {
        return
      }
      const msg = toUserMessage(error, 'solana')
      useWalletStore.getState().setEcosystemState('solana', { status: 'error', error: msg })
      useToastStore.getState().push({ type: 'error', message: msg })
    })
  }, [connect, wallet])

  useEffect(() => {
    const store = useWalletStore.getState()
    if (connected && publicKey && wallet) {
      safeStorage.set(STORAGE_KEYS.solana, wallet.adapter.name)
      store.setEcosystemState('solana', {
        status: 'connected',
        address: publicKey.toBase58(),
        walletName: wallet.adapter.name,
        walletIcon: wallet.adapter.icon,
      })
      return
    }

    if (connecting) {
      store.setEcosystemState('solana', {
        status: 'connecting',
        walletName: wallet?.adapter.name ?? connectingNameRef.current ?? undefined,
        walletIcon: wallet?.adapter.icon,
      })
      return
    }

    if (store.solana.status === 'connected' && !connected) {
      store.setEcosystemState('solana', { status: 'idle' })
    }
  }, [connected, connecting, publicKey, wallet])

  return null
}

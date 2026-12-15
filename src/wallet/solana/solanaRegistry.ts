import { WalletReadyState, type WalletName } from '@solana/wallet-adapter-base'
import { create } from 'zustand'

export interface SolanaWalletEntry {
  name: string
  icon: string
  readyState: WalletReadyState
  installed: boolean
}

interface SolanaActions {
  connectWallet: (name: WalletName) => void
  disconnectWallet: () => Promise<void>
  fetchBalance: (address: string) => Promise<string | null>
}

interface SolanaRegistryState {
  wallets: SolanaWalletEntry[]
  actions: SolanaActions | null
  setWallets: (wallets: SolanaWalletEntry[]) => void
  setActions: (actions: SolanaActions | null) => void
}

export const useSolanaRegistry = create<SolanaRegistryState>((set) => ({
  wallets: [],
  actions: null,
  setWallets: (wallets) => set({ wallets }),
  setActions: (actions) => set({ actions }),
}))

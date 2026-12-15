import { create } from 'zustand'
import type { Ecosystem, EcosystemWalletState } from './types'

type DisconnectHandler = () => Promise<void> | void

const disconnectHandlers = new Map<Ecosystem, DisconnectHandler>()

export function registerDisconnectHandler(
  ecosystem: Ecosystem,
  handler: DisconnectHandler,
): () => void {
  disconnectHandlers.set(ecosystem, handler)
  return () => {
    if (disconnectHandlers.get(ecosystem) === handler) {
      disconnectHandlers.delete(ecosystem)
    }
  }
}

export interface WalletStoreState {
  evm: EcosystemWalletState
  solana: EcosystemWalletState
  cosmos: EcosystemWalletState
  modalOpen: boolean
  focusedEcosystem: Ecosystem | null
  openWalletModal: (ecosystem?: Ecosystem) => void
  closeWalletModal: () => void
  setEcosystemState: (ecosystem: Ecosystem, next: EcosystemWalletState) => void
  disconnect: (ecosystem: Ecosystem) => Promise<void>
}

const INITIAL_ECOSYSTEM: EcosystemWalletState = { status: 'idle' }

export const useWalletStore = create<WalletStoreState>((set) => ({
  evm: INITIAL_ECOSYSTEM,
  solana: INITIAL_ECOSYSTEM,
  cosmos: INITIAL_ECOSYSTEM,
  modalOpen: false,
  focusedEcosystem: null,
  openWalletModal: (ecosystem) =>
    set({
      modalOpen: true,
      focusedEcosystem: ecosystem ?? null,
    }),
  closeWalletModal: () =>
    set({
      modalOpen: false,
      focusedEcosystem: null,
    }),
  setEcosystemState: (ecosystem, next) =>
    set({
      [ecosystem]: next,
    }),
  disconnect: async (ecosystem) => {
    const handler = disconnectHandlers.get(ecosystem)
    if (handler) {
      await handler()
    }
    set({
      [ecosystem]: { status: 'idle' },
    })
  },
}))

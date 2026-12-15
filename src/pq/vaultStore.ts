import { create } from 'zustand'

export interface VaultState {
  unlocked: boolean
  publicKey: Uint8Array | null
  fingerprint: string | null
  setUnlocked: (publicKey: Uint8Array, fingerprint: string) => void
  setLocked: () => void
}

export const useVaultStore = create<VaultState>((set) => ({
  unlocked: false,
  publicKey: null,
  fingerprint: null,
  setUnlocked: (publicKey, fingerprint) =>
    set({
      unlocked: true,
      publicKey,
      fingerprint,
    }),
  setLocked: () =>
    set({
      unlocked: false,
      publicKey: null,
      fingerprint: null,
    }),
}))

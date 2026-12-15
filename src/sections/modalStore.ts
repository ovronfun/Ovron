import { create } from 'zustand'

interface LandingModalState {
  securityOpen: boolean
  openSecurityModal: () => void
  closeModals: () => void
}

export const useLandingModalStore = create<LandingModalState>((set) => ({
  securityOpen: false,
  openSecurityModal: () => set({ securityOpen: true }),
  closeModals: () => set({ securityOpen: false }),
}))

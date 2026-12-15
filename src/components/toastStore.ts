import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  type: ToastType
  message: string
  explorerUrl?: string
  explorerLabel?: string
}

export interface NewToastInput {
  type: ToastType
  message: string
  explorerUrl?: string
  explorerLabel?: string
}

interface ToastState {
  items: ToastItem[]
  push: (input: NewToastInput) => string
  dismiss: (id: string) => void
  clear: () => void
}

let toastSequence = 0

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (input) => {
    toastSequence += 1
    const id = `toast-${toastSequence}`
    set((state) => ({
      items: [...state.items, { ...input, id }],
    }))
    return id
  },
  dismiss: (id) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }))
  },
  clear: () => {
    set({ items: [] })
  },
}))

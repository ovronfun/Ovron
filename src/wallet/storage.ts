export const safeStorage = {
  get(key: string): string | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null
      }
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return
      }
      window.localStorage.setItem(key, value)
    } catch {
      // Safari private mode and restricted contexts throw on write.
    }
  },
  remove(key: string): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return
      }
      window.localStorage.removeItem(key)
    } catch {
      // Ignore storage removal errors in restricted contexts.
    }
  },
}

export const log = {
  debug(...args: unknown[]): void {
    if (import.meta.env.DEV) {
      console.debug('[ovron]', ...args)
    }
  },
  info(...args: unknown[]): void {
    if (import.meta.env.DEV) {
      console.info('[ovron]', ...args)
    }
  },
  warn(...args: unknown[]): void {
    if (import.meta.env.DEV) {
      console.warn('[ovron]', ...args)
    }
  },
  error(...args: unknown[]): void {
    if (import.meta.env.DEV) {
      console.error('[ovron]', ...args)
    }
  },
}

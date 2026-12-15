import { useToastStore } from '../components/toastStore'
import { log } from './log'

const USER_ACTION_WINDOW_MS = 4000

function isBenignBrowserNoise(reasonOrMessage: unknown): boolean {
  const msg =
    typeof reasonOrMessage === 'string'
      ? reasonOrMessage
      : reasonOrMessage instanceof Error
        ? reasonOrMessage.message
        : ''
  return (
    msg.includes('ResizeObserver loop') ||
    msg.includes('Script error.') ||
    msg.includes('Non-Error promise rejection')
  )
}

/** Attach global error and rejection listeners routed to dev-only logs and conditional user toasts. */
export function registerGlobalErrorHandlers(): () => void {
  if (typeof window === 'undefined') {
    return () => undefined
  }

  let lastUserActionAt = 0

  const markUserAction = () => {
    lastUserActionAt = Date.now()
  }

  const hasRecentUserAction = () =>
    lastUserActionAt > 0 && Date.now() - lastUserActionAt <= USER_ACTION_WINDOW_MS

  const onError = (event: ErrorEvent) => {
    const payload = event.error ?? event.message
    log.error('Unhandled window error', payload)

    if (
      hasRecentUserAction() &&
      event.error !== undefined &&
      !isBenignBrowserNoise(event.error ?? event.message)
    ) {
      lastUserActionAt = 0
      useToastStore.getState().push({
        type: 'error',
        message: 'Something went wrong. Please try again.',
      })
    }
  }

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    log.error('Unhandled promise rejection', event.reason)

    if (hasRecentUserAction() && !isBenignBrowserNoise(event.reason)) {
      lastUserActionAt = 0
      useToastStore.getState().push({
        type: 'error',
        message: 'Something went wrong. Please try again.',
      })
    }
  }

  window.addEventListener('pointerdown', markUserAction, { capture: true, passive: true })
  window.addEventListener('keydown', markUserAction, { capture: true, passive: true })
  window.addEventListener('submit', markUserAction, { capture: true, passive: true })
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onUnhandledRejection)

  return () => {
    window.removeEventListener('pointerdown', markUserAction, { capture: true })
    window.removeEventListener('keydown', markUserAction, { capture: true })
    window.removeEventListener('submit', markUserAction, { capture: true })
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onUnhandledRejection)
  }
}

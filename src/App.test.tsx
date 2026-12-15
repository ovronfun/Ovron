import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useToastStore } from './components/toastStore'
import { registerGlobalErrorHandlers } from './lib/globalErrors'

function ThrowingChild(): never {
  throw new Error('Boom in render')
}

describe('App routes smoke suite', () => {
  afterEach(() => {
    useToastStore.getState().clear()
  })

  it('renders Ovron landing page on /', () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(screen.getByRole('heading', { name: /Sign past the/i })).toBeInTheDocument()
  })

  it.each([
    ['/app', 'Overview'],
    ['/app/scan', 'Scanner'],
    ['/app/vault', 'Vault'],
    ['/app/anchor', 'Anchor'],
    ['/app/inspect', 'Inspector'],
    ['/privacy', 'Privacy'],
    ['/terms', 'Terms'],
    ['/disclosures', 'Disclosures'],
    ['/unknown-path', 'Not Found'],
  ])('renders %s without throwing', async (path, expectedHeading) => {
    window.history.pushState({}, '', path)
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: expectedHeading }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })
})

describe('ErrorBoundary and global error handling', () => {
  it('renders calm fallback UI on page errors and silent fallback on scene errors', () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/broken">
        <ThrowingChild />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something broke on this page.')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go home' })).toBeInTheDocument()

    rerender(
      <ErrorBoundary silent>
        <ThrowingChild />
      </ErrorBoundary>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows a toast only when an unhandled rejection follows a user action', () => {
    useToastStore.getState().clear()
    const cleanup = registerGlobalErrorHandlers()
    try {
      const rejectEvent = new Event('unhandledrejection') as PromiseRejectionEvent
      Object.defineProperty(rejectEvent, 'reason', { value: new Error('background glitch') })
      window.dispatchEvent(rejectEvent)
      expect(useToastStore.getState().items).toHaveLength(0)

      window.dispatchEvent(new Event('pointerdown'))
      const userRejectEvent = new Event('unhandledrejection') as PromiseRejectionEvent
      Object.defineProperty(userRejectEvent, 'reason', { value: new Error('action failure') })
      window.dispatchEvent(userRejectEvent)
      expect(useToastStore.getState().items).toHaveLength(1)
    } finally {
      useToastStore.getState().clear()
      cleanup()
    }
  })
})

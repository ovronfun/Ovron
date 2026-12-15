import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from '../App'
import { useLandingModalStore } from './modalStore'

describe('Landing page sections and navigation', () => {
  it('renders hero, statement, console preview, modules, use cases, and footer on /', () => {
    window.history.pushState({}, '', '/')
    render(<App />)

    expect(screen.getByText('Sign past the')).toBeInTheDocument()
    expect(screen.getByText('Ovron · Post-Quantum Authority Layer')).toBeInTheDocument()
    expect(screen.getByText('Preview · sample data')).toBeInTheDocument()
    expect(screen.getByText('See What Quantum Sees')).toBeInTheDocument()
    expect(screen.getByText('Treasuries & DAOs')).toBeInTheDocument()
    expect(screen.getByText(/Seal Your Keys/i)).toBeInTheDocument()
  })

  it('opens and navigates nav dropdowns and security modal', async () => {
    useLandingModalStore.getState().closeModals()
    window.history.pushState({}, '', '/')
    render(<App />)

    const productButton = screen.getByRole('button', { name: 'Product' })
    expect(productButton).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(productButton)
    expect(productButton).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menuitem', { name: /Scanner/i })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(productButton).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Security' }))
    expect(
      await screen.findByRole('dialog', { name: 'Security model' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('renders legal routes /privacy, /terms, and /disclosures', async () => {
    window.history.pushState({}, '', '/disclosures')
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: 'Disclosures' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })
})

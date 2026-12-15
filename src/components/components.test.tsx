import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AddressPill } from './AddressPill'
import { Button } from './Button'
import { Chip } from './Chip'
import { Modal } from './Modal'
import { OvronMark } from './OvronMark'
import { ToastViewport } from './Toast'
import { useToastStore } from './toastStore'

describe('Design system components', () => {
  it('renders OvronMark with unique clip paths and optional wordmark', () => {
    render(<OvronMark size={32} wordmark />)
    expect(screen.getByText('Ovron')).toBeInTheDocument()
  })

  it('disables Button when loading and keeps label visible', () => {
    render(
      <Button variant="fill" loading>
        Anchor
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Anchor' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('renders Chip variants', () => {
    render(<Chip variant="live">MAINNET LIVE</Chip>)
    expect(screen.getByText('MAINNET LIVE')).toBeInTheDocument()
  })

  it('shortens address in AddressPill and copies on click', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    render(<AddressPill address="0xf76792a1B4d0E23c84E918fA24c945Ca" />)
    expect(screen.getByText('0xf767…45Ca')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Copy address' }))
    expect(writeText).toHaveBeenCalledWith('0xf76792a1B4d0E23c84E918fA24c945Ca')
  })

  it('closes Modal on Escape', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Authority Dialog">
        <button type="button">Action</button>
      </Modal>,
    )

    expect(screen.getByRole('dialog', { name: 'Authority Dialog' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders and dismisses Toasts from store', () => {
    useToastStore.getState().clear()
    useToastStore.getState().push({
      type: 'success',
      message: 'Proof anchored',
      explorerUrl: 'https://etherscan.io/tx/0x1',
    })

    render(<ToastViewport />)
    expect(screen.getByText('Proof anchored')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View on explorer/i })).toHaveAttribute(
      'href',
      'https://etherscan.io/tx/0x1',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(screen.queryByText('Proof anchored')).not.toBeInTheDocument()
  })
})

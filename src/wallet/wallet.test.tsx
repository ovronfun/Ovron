import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NetworkAddFailedError, toUserMessage, WalletMissingProviderError } from './errors'
import { discoverEvmProvider, type Eip1193Provider } from './evm/eip6963'
import { safeStorage } from './storage'
import { WalletIcon } from './WalletIcon'

describe('toUserMessage', () => {
  it('maps every EVM, Solana, Keplr, and unknown error condition', () => {
    expect(toUserMessage({ code: 4001 }, 'evm')).toBe('Request cancelled in MetaMask.')
    expect(toUserMessage({ name: 'UserRejectedRequestError' }, 'evm')).toBe(
      'Request cancelled in MetaMask.',
    )
    expect(toUserMessage({ code: -32002 }, 'evm')).toBe(
      'MetaMask already has a request open. Open the extension to finish it.',
    )
    expect(toUserMessage(new NetworkAddFailedError(), 'evm')).toBe(
      "Couldn't add this network to MetaMask.",
    )
    expect(toUserMessage(new WalletMissingProviderError('evm'), 'evm')).toBe(
      "MetaMask isn't installed in this browser.",
    )

    expect(toUserMessage({ name: 'WalletNotReadyError' }, 'solana')).toBe(
      "That wallet isn't installed.",
    )
    expect(
      toUserMessage(
        { name: 'WalletConnectionError', message: 'User rejected the request.' },
        'solana',
      ),
    ).toBe('Connection cancelled in your wallet.')

    expect(toUserMessage(new WalletMissingProviderError('cosmos'), 'cosmos')).toBe(
      "Keplr isn't installed in this browser.",
    )
    expect(toUserMessage(new Error('Request rejected'), 'cosmos')).toBe(
      'Request cancelled in Keplr.',
    )

    expect(toUserMessage(new Error('unexpected glitch'), 'evm')).toBe(
      'Something went wrong connecting. Please try again.',
    )
  })
})

describe('EIP-6963 discovery', () => {
  afterEach(() => {
    vi.useRealTimers()
    delete (window as unknown as { ethereum?: unknown }).ethereum
  })

  it('selects MetaMask by io.metamask rdns when announced', async () => {
    const fakeProvider: Eip1193Provider = {
      request: vi.fn().mockResolvedValue([]),
    }

    const listener = () => {
      window.dispatchEvent(
        new CustomEvent('eip6963:announceProvider', {
          detail: {
            info: {
              uuid: 'mm-1',
              name: 'MetaMask',
              icon: 'data:image/svg+xml,<svg></svg>',
              rdns: 'io.metamask',
            },
            provider: fakeProvider,
          },
        }),
      )
    }

    window.addEventListener('eip6963:requestProvider', listener)
    const found = await discoverEvmProvider()
    window.removeEventListener('eip6963:requestProvider', listener)

    expect(found).not.toBeNull()
    expect(found?.rdns).toBe('io.metamask')
    expect(found?.name).toBe('MetaMask')
    expect(found?.isFallback).toBe(false)
  })

  it('falls back to Browser wallet only when no EIP-6963 provider arrives within 400ms', async () => {
    vi.useFakeTimers()
    const fakeEth: Eip1193Provider = {
      request: vi.fn().mockResolvedValue([]),
    }
    ;(window as unknown as { ethereum?: unknown }).ethereum = fakeEth

    const promise = discoverEvmProvider(undefined, 400)
    await vi.advanceTimersByTimeAsync(400)
    const found = await promise

    expect(found).not.toBeNull()
    expect(found?.name).toBe('Browser wallet')
    expect(found?.isFallback).toBe(true)
  })
})

describe('safeStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reads, writes, and removes without throwing when localStorage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    expect(safeStorage.get('ovron.evm')).toBeNull()
    expect(() => safeStorage.set('ovron.evm', 'io.metamask')).not.toThrow()
    expect(() => safeStorage.remove('ovron.evm')).not.toThrow()
  })
})

describe('WalletIcon', () => {
  it('falls back from runtime icon to local svg and finally initial letter', () => {
    render(<WalletIcon name="Keplr" runtimeIcon="broken://icon" fallbackFile="keplr.svg" />)
    const img = screen.getByRole('img', { name: 'Keplr logo' })
    expect(img).toHaveAttribute('src', 'broken://icon')

    fireEvent.error(img)
    expect(screen.getByRole('img', { name: 'Keplr logo' })).toHaveAttribute(
      'src',
      '/wallets/keplr.svg',
    )

    fireEvent.error(screen.getByRole('img', { name: 'Keplr logo' }))
    expect(screen.getByLabelText('Keplr logo')).toHaveTextContent('K')
  })
})

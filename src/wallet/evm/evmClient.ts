import { createWalletClient, custom, numberToHex, type Address, type WalletClient } from 'viem'
import { EVM_CHAINS, getEvmPublicClient } from '../../chain/chains'
import { useToastStore } from '../../components/toastStore'
import { formatBigIntUnits } from '../../lib/format'
import { NetworkAddFailedError, toUserMessage, WalletMissingProviderError } from '../errors'
import { safeStorage } from '../storage'
import { useWalletStore } from '../store'
import { STORAGE_KEYS } from '../types'
import { discoverEvmProvider, type Eip1193Provider } from './eip6963'

let activeProvider: Eip1193Provider | null = null
let activeWalletClient: WalletClient | null = null

let accountsListener: ((accounts: unknown) => void) | null = null
let chainListener: ((chainHex: unknown) => void) | null = null
let disconnectListener: (() => void) | null = null

function parseChainIdHex(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string') {
    const parsed = value.startsWith('0x') ? Number.parseInt(value, 16) : Number.parseInt(value, 10)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function detachListeners(): void {
  if (!activeProvider) {
    return
  }
  if (accountsListener) {
    activeProvider.removeListener?.('accountsChanged', accountsListener)
    accountsListener = null
  }
  if (chainListener) {
    activeProvider.removeListener?.('chainChanged', chainListener)
    chainListener = null
  }
  if (disconnectListener) {
    activeProvider.removeListener?.('disconnect', disconnectListener)
    disconnectListener = null
  }
}

function attachListeners(provider: Eip1193Provider): void {
  detachListeners()

  accountsListener = (rawAccounts: unknown) => {
    const accounts = Array.isArray(rawAccounts) ? rawAccounts : []
    const nextAddress = typeof accounts[0] === 'string' ? accounts[0] : null
    if (!nextAddress) {
      disconnectEvm()
      useWalletStore.getState().setEcosystemState('evm', { status: 'idle' })
      return
    }
    const prev = useWalletStore.getState().evm
    useWalletStore.getState().setEcosystemState('evm', {
      ...prev,
      status: 'connected',
      address: nextAddress,
    })
  }

  chainListener = (rawChainId: unknown) => {
    const parsed = parseChainIdHex(rawChainId)
    if (parsed === null) {
      return
    }
    const prev = useWalletStore.getState().evm
    if (prev.status === 'connected') {
      useWalletStore.getState().setEcosystemState('evm', {
        ...prev,
        chainId: parsed,
      })
    }
  }

  disconnectListener = () => {
    disconnectEvm()
    useWalletStore.getState().setEcosystemState('evm', { status: 'idle' })
  }

  provider.on?.('accountsChanged', accountsListener)
  provider.on?.('chainChanged', chainListener)
  provider.on?.('disconnect', disconnectListener)
}

export { getEvmPublicClient }

export function getEvmWalletClient(): WalletClient | null {
  return activeWalletClient
}

export function getMetaMaskInstallUrl(): { href: string; label: string } {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    if (isMobile) {
      return {
        href: `https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`,
        label: 'Open in MetaMask',
      }
    }
  }
  return {
    href: 'https://metamask.io/download/',
    label: 'Install',
  }
}

export async function connectEvm(): Promise<void> {
  const store = useWalletStore.getState()
  const discovered = await discoverEvmProvider()
  if (!discovered) {
    const err = new WalletMissingProviderError('evm')
    const msg = toUserMessage(err, 'evm')
    store.setEcosystemState('evm', { status: 'error', error: msg })
    useToastStore.getState().push({ type: 'error', message: msg })
    return
  }

  store.setEcosystemState('evm', {
    status: 'connecting',
    walletName: discovered.name,
    walletIcon: discovered.icon,
  })

  try {
    const rawAccounts = await discovered.provider.request({ method: 'eth_requestAccounts' })
    const accounts = Array.isArray(rawAccounts) ? rawAccounts : []
    const address = typeof accounts[0] === 'string' ? accounts[0] : null
    if (!address) {
      throw new Error('No EVM account returned')
    }

    const rawChain = await discovered.provider.request({ method: 'eth_chainId' })
    const chainId = parseChainIdHex(rawChain) ?? 1

    activeProvider = discovered.provider
    activeWalletClient = createWalletClient({
      account: address as Address,
      transport: custom(discovered.provider),
    })

    attachListeners(discovered.provider)
    safeStorage.set(STORAGE_KEYS.evm, discovered.rdns)

    store.setEcosystemState('evm', {
      status: 'connected',
      address,
      chainId,
      walletName: discovered.name,
      walletIcon: discovered.icon,
    })
  } catch (error) {
    const msg = toUserMessage(error, 'evm')
    store.setEcosystemState('evm', { status: 'error', error: msg })
    useToastStore.getState().push({ type: 'error', message: msg })
  }
}

export async function silentReconnectEvm(): Promise<void> {
  const savedRdns = safeStorage.get(STORAGE_KEYS.evm)
  if (!savedRdns) {
    return
  }
  const discovered = await discoverEvmProvider(savedRdns)
  if (!discovered) {
    return
  }

  try {
    const rawAccounts = await discovered.provider.request({ method: 'eth_accounts' })
    const accounts = Array.isArray(rawAccounts) ? rawAccounts : []
    const address = typeof accounts[0] === 'string' ? accounts[0] : null
    if (!address) {
      safeStorage.remove(STORAGE_KEYS.evm)
      return
    }

    const rawChain = await discovered.provider.request({ method: 'eth_chainId' })
    const chainId = parseChainIdHex(rawChain) ?? 1

    activeProvider = discovered.provider
    activeWalletClient = createWalletClient({
      account: address as Address,
      transport: custom(discovered.provider),
    })
    attachListeners(discovered.provider)

    useWalletStore.getState().setEcosystemState('evm', {
      status: 'connected',
      address,
      chainId,
      walletName: discovered.name,
      walletIcon: discovered.icon,
    })
  } catch {
    // Silent reconnect should never surface popups or uncaught errors.
  }
}

export function disconnectEvm(): void {
  detachListeners()
  activeProvider = null
  activeWalletClient = null
  safeStorage.remove(STORAGE_KEYS.evm)
}

export async function switchEvmChain(targetChainId: number): Promise<void> {
  if (!activeProvider) {
    return
  }

  const cfg = EVM_CHAINS.find((c) => c.id === targetChainId)
  const hexId = numberToHex(targetChainId)

  try {
    await activeProvider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: hexId }],
    })
    const prev = useWalletStore.getState().evm
    useWalletStore.getState().setEcosystemState('evm', {
      ...prev,
      chainId: targetChainId,
    })
  } catch (error) {
    const errCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: unknown }).code
        : null

    if (errCode === 4902 && cfg?.rpcUrl) {
      try {
        await activeProvider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: hexId,
              chainName: cfg.name,
              nativeCurrency: cfg.chain.nativeCurrency,
              rpcUrls: [cfg.rpcUrl],
              blockExplorerUrls: cfg.explorerUrl ? [cfg.explorerUrl] : undefined,
            },
          ],
        })
        await activeProvider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: hexId }],
        })
        const prev = useWalletStore.getState().evm
        useWalletStore.getState().setEcosystemState('evm', {
          ...prev,
          chainId: targetChainId,
        })
        return
      } catch (addError) {
        const addCode =
          typeof addError === 'object' && addError !== null && 'code' in addError
            ? (addError as { code?: unknown }).code
            : null
        const mapped = addCode === 4001 ? addError : new NetworkAddFailedError()
        useToastStore.getState().push({ type: 'error', message: toUserMessage(mapped, 'evm') })
        return
      }
    }

    useToastStore.getState().push({ type: 'error', message: toUserMessage(error, 'evm') })
  }
}

export async function fetchEvmBalance(chainId: number, address: string): Promise<string | null> {
  const client = getEvmPublicClient(chainId)
  if (!client) {
    return null
  }
  try {
    const wei = await client.getBalance({ address: address as Address })
    return formatBigIntUnits(wei, 18, 4)
  } catch {
    return null
  }
}

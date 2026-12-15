import type { Keplr, Window as KeplrWindow } from '@keplr-wallet/types'
import { fetchWithTimeout, READ_TIMEOUT_MS } from '../../chain/rpc'
import { env } from '../../config/env'
import { useToastStore } from '../../components/toastStore'
import { formatBigIntUnits } from '../../lib/format'
import { toUserMessage, WalletMissingProviderError } from '../errors'
import { safeStorage } from '../storage'
import { useWalletStore } from '../store'
import { STORAGE_KEYS } from '../types'

export const COSMOS_CHAIN_ID = 'cosmoshub-4'

let keystoreListener: (() => void) | null = null

function getWindowKeplr(): Keplr | null {
  if (typeof window === 'undefined') {
    return null
  }
  return (window as KeplrWindow).keplr ?? null
}

export async function detectKeplr(maxWaitMs = 3000): Promise<Keplr | null> {
  const immediate = getWindowKeplr()
  if (immediate) {
    return immediate
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null
  }

  if (document.readyState !== 'complete') {
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, maxWaitMs)
      const onLoad = () => {
        window.clearTimeout(timer)
        resolve()
      }
      window.addEventListener('load', onLoad, { once: true })
    })
  }

  const afterLoad = getWindowKeplr()
  if (afterLoad) {
    return afterLoad
  }

  const deadline = Date.now() + Math.min(maxWaitMs, 600)
  while (Date.now() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 100))
    const found = getWindowKeplr()
    if (found) {
      return found
    }
  }

  return null
}

async function refreshKeplrAccount(): Promise<void> {
  const keplr = getWindowKeplr()
  if (!keplr) {
    return
  }
  try {
    const key = await keplr.getKey(COSMOS_CHAIN_ID)
    useWalletStore.getState().setEcosystemState('cosmos', {
      status: 'connected',
      address: key.bech32Address,
      walletName: key.name ? `Keplr (${key.name})` : 'Keplr',
      walletIcon: '/wallets/keplr.svg',
    })
  } catch {
    disconnectKeplr()
    useWalletStore.getState().setEcosystemState('cosmos', { status: 'idle' })
  }
}

function attachKeplrListener(): void {
  if (typeof window === 'undefined') {
    return
  }
  if (keystoreListener) {
    window.removeEventListener('keplr_keystorechange', keystoreListener)
  }
  keystoreListener = () => {
    void refreshKeplrAccount()
  }
  window.addEventListener('keplr_keystorechange', keystoreListener)
}

export async function connectKeplr(): Promise<void> {
  const store = useWalletStore.getState()
  const keplr = await detectKeplr()
  if (!keplr) {
    const msg = toUserMessage(new WalletMissingProviderError('cosmos'), 'cosmos')
    store.setEcosystemState('cosmos', { status: 'error', error: msg })
    useToastStore.getState().push({ type: 'error', message: msg })
    return
  }

  store.setEcosystemState('cosmos', {
    status: 'connecting',
    walletName: 'Keplr',
    walletIcon: '/wallets/keplr.svg',
  })

  try {
    await keplr.enable(COSMOS_CHAIN_ID)
    const key = await keplr.getKey(COSMOS_CHAIN_ID)
    attachKeplrListener()
    safeStorage.set(STORAGE_KEYS.cosmos, 'keplr')

    store.setEcosystemState('cosmos', {
      status: 'connected',
      address: key.bech32Address,
      walletName: key.name ? `Keplr (${key.name})` : 'Keplr',
      walletIcon: '/wallets/keplr.svg',
    })
  } catch (error) {
    const msg = toUserMessage(error, 'cosmos')
    store.setEcosystemState('cosmos', { status: 'error', error: msg })
    useToastStore.getState().push({ type: 'error', message: msg })
  }
}

export async function silentReconnectKeplr(): Promise<void> {
  if (!safeStorage.get(STORAGE_KEYS.cosmos)) {
    return
  }
  const keplr = await detectKeplr()
  if (!keplr) {
    return
  }
  try {
    await keplr.enable(COSMOS_CHAIN_ID)
    const key = await keplr.getKey(COSMOS_CHAIN_ID)
    attachKeplrListener()
    useWalletStore.getState().setEcosystemState('cosmos', {
      status: 'connected',
      address: key.bech32Address,
      walletName: key.name ? `Keplr (${key.name})` : 'Keplr',
      walletIcon: '/wallets/keplr.svg',
    })
  } catch {
    // Silent reconnect stays quiet if locked or revoked.
  }
}

export function disconnectKeplr(): void {
  if (typeof window !== 'undefined' && keystoreListener) {
    window.removeEventListener('keplr_keystorechange', keystoreListener)
    keystoreListener = null
  }
  safeStorage.remove(STORAGE_KEYS.cosmos)
}

export function getKeplrOfflineSigner() {
  const keplr = getWindowKeplr()
  if (!keplr) {
    return null
  }
  return keplr.getOfflineSignerAuto(COSMOS_CHAIN_ID)
}

export async function fetchCosmosBalance(bech32Address: string): Promise<string | null> {
  if (!env.cosmosRest) {
    return null
  }
  try {
    const base = env.cosmosRest.replace(/\/$/, '')
    const res = await fetchWithTimeout(`${base}/cosmos/bank/v1beta1/balances/${bech32Address}`, {
      label: 'Cosmos REST',
      timeoutMs: READ_TIMEOUT_MS,
    })
    if (!res.ok) {
      return null
    }
    const json = (await res.json()) as {
      balances?: Array<{ denom?: string; amount?: string }>
    }
    const uatom = json.balances?.find((b) => b.denom === 'uatom')
    if (!uatom?.amount || !/^\d+$/.test(uatom.amount)) {
      return '0'
    }
    return formatBigIntUnits(BigInt(uatom.amount), 6, 4)
  } catch {
    return null
  }
}

export function isMobileKeplrEnvironment(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

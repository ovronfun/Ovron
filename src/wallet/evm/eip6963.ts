export interface Eip1193Provider {
  request: (args: {
    method: string
    params?: unknown[] | Record<string, unknown>
  }) => Promise<unknown>
  on?: (event: string, listener: (...args: unknown[]) => void) => void
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void
}

export interface Eip6963ProviderInfo {
  uuid: string
  name: string
  icon: string
  rdns: string
}

export interface Eip6963ProviderDetail {
  info: Eip6963ProviderInfo
  provider: Eip1193Provider
}

export interface DiscoveredEvmProvider {
  rdns: string
  name: string
  icon?: string
  provider: Eip1193Provider
  isFallback: boolean
}

const METAMASK_RDNS = new Set(['io.metamask', 'io.metamask.flask'])
const DISCOVERY_TIMEOUT_MS = 400

function isValidProviderDetail(value: unknown): value is Eip6963ProviderDetail {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const detail = value as Partial<Eip6963ProviderDetail>
  return Boolean(
    detail.info &&
    typeof detail.info.uuid === 'string' &&
    typeof detail.info.name === 'string' &&
    typeof detail.info.rdns === 'string' &&
    detail.provider &&
    typeof detail.provider.request === 'function',
  )
}

function getInjectedFallback(): Eip1193Provider | null {
  if (typeof window === 'undefined') {
    return null
  }
  const eth = (window as unknown as { ethereum?: unknown }).ethereum
  if (
    typeof eth === 'object' &&
    eth !== null &&
    typeof (eth as Eip1193Provider).request === 'function'
  ) {
    return eth as Eip1193Provider
  }
  return null
}

export function pickPreferredEvmProvider(
  providers: Map<string, Eip6963ProviderDetail>,
  preferredRdns?: string | null,
): DiscoveredEvmProvider | null {
  if (preferredRdns) {
    for (const entry of providers.values()) {
      if (entry.info.rdns === preferredRdns) {
        return {
          rdns: entry.info.rdns,
          name: entry.info.name,
          icon: entry.info.icon,
          provider: entry.provider,
          isFallback: false,
        }
      }
    }
  }

  for (const entry of providers.values()) {
    if (METAMASK_RDNS.has(entry.info.rdns)) {
      return {
        rdns: entry.info.rdns,
        name: entry.info.name,
        icon: entry.info.icon,
        provider: entry.provider,
        isFallback: false,
      }
    }
  }

  if (providers.size === 0) {
    const fallback = getInjectedFallback()
    if (fallback) {
      return {
        rdns: 'browser.injected',
        name: 'Browser wallet',
        provider: fallback,
        isFallback: true,
      }
    }
  }

  return null
}

export function discoverEvmProvider(
  preferredRdns?: string | null,
  timeoutMs = DISCOVERY_TIMEOUT_MS,
): Promise<DiscoveredEvmProvider | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null)
  }

  return new Promise((resolve) => {
    const providers = new Map<string, Eip6963ProviderDetail>()
    let settled = false
    let timerId = 0

    const finish = (result: DiscoveredEvmProvider | null) => {
      if (settled) {
        return
      }
      settled = true
      window.clearTimeout(timerId)
      window.removeEventListener('eip6963:announceProvider', onAnnounce)
      resolve(result)
    }

    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail
      if (!isValidProviderDetail(detail)) {
        return
      }
      providers.set(detail.info.uuid, detail)

      const isTarget = preferredRdns
        ? detail.info.rdns === preferredRdns
        : METAMASK_RDNS.has(detail.info.rdns)

      if (isTarget) {
        finish({
          rdns: detail.info.rdns,
          name: detail.info.name,
          icon: detail.info.icon,
          provider: detail.provider,
          isFallback: false,
        })
      }
    }

    window.addEventListener('eip6963:announceProvider', onAnnounce)
    window.dispatchEvent(new Event('eip6963:requestProvider'))

    timerId = window.setTimeout(() => {
      finish(pickPreferredEvmProvider(providers, preferredRdns))
    }, timeoutMs)
  })
}

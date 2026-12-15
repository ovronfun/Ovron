import { clusterApiUrl, Connection } from '@solana/web3.js'
import { createPublicClient, defineChain, http, type Chain, type PublicClient } from 'viem'
import { arbitrum, base, mainnet, optimism } from 'viem/chains'
import { env } from '../config/env'
import { createTimedRpcFetch, READ_TIMEOUT_MS } from './rpc'

export interface EvmChainConfig {
  id: number
  caip2: `eip155:${number}`
  key: 'ethereum' | 'base' | 'arbitrum' | 'optimism' | 'robinhood'
  name: string
  shortLabel: string
  rpcUrl: string | null
  explorerUrl: string | null
  dotColor: string
  chain: Chain
  txUrl: (hash: string) => string | null
  addressUrl: (address: string) => string | null
}

function makeExplorerUrls(baseUrl: string | null) {
  const clean = baseUrl ? baseUrl.replace(/\/$/, '') : null
  return {
    txUrl: (hash: string) => (clean ? `${clean}/tx/${hash}` : null),
    addressUrl: (address: string) => (clean ? `${clean}/address/${address}` : null),
  }
}

const robinhoodChain =
  env.rhRpc && env.rhExplorer
    ? defineChain({
        id: 4663,
        name: 'Robinhood Chain',
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        rpcUrls: { default: { http: [env.rhRpc] } },
        blockExplorers: { default: { name: 'Explorer', url: env.rhExplorer } },
      })
    : null

const CORE_EVM_CHAINS: EvmChainConfig[] = [
  {
    id: mainnet.id,
    caip2: `eip155:${mainnet.id}`,
    key: 'ethereum',
    name: 'Ethereum',
    shortLabel: 'Ethereum',
    rpcUrl: env.ethRpc,
    explorerUrl: 'https://etherscan.io',
    dotColor: '#ee6e57',
    chain: mainnet,
    ...makeExplorerUrls('https://etherscan.io'),
  },
  {
    id: base.id,
    caip2: `eip155:${base.id}`,
    key: 'base',
    name: 'Base',
    shortLabel: 'Base',
    rpcUrl: env.baseRpc,
    explorerUrl: 'https://basescan.org',
    dotColor: '#8fa3c7',
    chain: base,
    ...makeExplorerUrls('https://basescan.org'),
  },
  {
    id: arbitrum.id,
    caip2: `eip155:${arbitrum.id}`,
    key: 'arbitrum',
    name: 'Arbitrum One',
    shortLabel: 'Arbitrum',
    rpcUrl: env.arbRpc,
    explorerUrl: 'https://arbiscan.io',
    dotColor: '#f6ae8e',
    chain: arbitrum,
    ...makeExplorerUrls('https://arbiscan.io'),
  },
  {
    id: optimism.id,
    caip2: `eip155:${optimism.id}`,
    key: 'optimism',
    name: 'OP Mainnet',
    shortLabel: 'Optimism',
    rpcUrl: env.opRpc,
    explorerUrl: 'https://optimistic.etherscan.io',
    dotColor: '#f42826',
    chain: optimism,
    ...makeExplorerUrls('https://optimistic.etherscan.io'),
  },
]

export const EVM_CHAINS: EvmChainConfig[] =
  robinhoodChain && env.rhRpc && env.rhExplorer
    ? [
        ...CORE_EVM_CHAINS,
        {
          id: robinhoodChain.id,
          caip2: `eip155:${robinhoodChain.id}`,
          key: 'robinhood',
          name: 'Robinhood Chain',
          shortLabel: 'Robinhood',
          rpcUrl: env.rhRpc,
          explorerUrl: env.rhExplorer,
          dotColor: '#cee0ba',
          chain: robinhoodChain,
          ...makeExplorerUrls(env.rhExplorer),
        },
      ]
    : CORE_EVM_CHAINS

export const SOLANA_CHAIN = {
  id: 'mainnet',
  caip2: 'solana:mainnet' as const,
  key: 'solana' as const,
  name: 'Solana',
  shortLabel: 'Solana',
  dotColor: '#f6ae8e',
  txUrl: (sig: string) => `https://solscan.io/tx/${sig}`,
  addressUrl: (address: string) => `https://solscan.io/account/${address}`,
}

export const COSMOS_CHAIN = {
  id: 'cosmoshub-4',
  caip2: 'cosmos:cosmoshub-4' as const,
  key: 'cosmos' as const,
  name: 'Cosmos Hub',
  shortLabel: 'Cosmos Hub',
  dotColor: '#cee0ba',
  txUrl: (hash: string) => `https://www.mintscan.io/cosmos/tx/${hash}`,
  addressUrl: (address: string) => `https://www.mintscan.io/cosmos/address/${address}`,
}

const clientCache = new Map<number, PublicClient>()

export function getEvmChain(chainId: number): EvmChainConfig | undefined {
  return EVM_CHAINS.find((c) => c.id === chainId)
}

export function getEvmAddressExplorerUrl(chainId: number, address: string): string | null {
  return getEvmChain(chainId)?.addressUrl(address) ?? null
}

export function getEvmPublicClient(chainId: number): PublicClient | null {
  const cached = clientCache.get(chainId)
  if (cached) {
    return cached
  }
  const cfg = getEvmChain(chainId)
  if (!cfg?.rpcUrl) {
    return null
  }
  const client = createPublicClient({
    chain: cfg.chain,
    transport: http(cfg.rpcUrl, { timeout: READ_TIMEOUT_MS }),
  })
  clientCache.set(chainId, client)
  return client
}

let cachedSolanaConnection: Connection | null = null

export function getSolanaConnection(): Connection {
  if (!cachedSolanaConnection) {
    cachedSolanaConnection = new Connection(env.solanaRpc ?? clusterApiUrl('mainnet-beta'), {
      commitment: 'confirmed',
      fetch: createTimedRpcFetch('Solana RPC', READ_TIMEOUT_MS),
    })
  }
  return cachedSolanaConnection
}

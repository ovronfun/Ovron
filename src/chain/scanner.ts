import { fromBech32 } from '@cosmjs/encoding'
import { PublicKey, type Connection } from '@solana/web3.js'
import { getAddress, isAddress, type Address } from 'viem'
import { env } from '../config/env'
import { formatBigIntUnits } from '../lib/format'
import type { Ecosystem } from '../wallet/types'
import {
  COSMOS_CHAIN,
  EVM_CHAINS,
  getEvmPublicClient,
  getSolanaConnection,
  SOLANA_CHAIN,
} from './chains'
import { fetchWithTimeout, READ_TIMEOUT_MS, RpcHttpError, withTimeout } from './rpc'

const PRICE_CACHE_MS = 5 * 60 * 1000
const SPL_TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const TOKEN_2022_PROGRAM = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb')

export interface DetectedAddress {
  ecosystem: Ecosystem
  normalized: string
}

export function detectAddressEcosystem(rawInput: string): DetectedAddress | null {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    return null
  }

  if (/^0x[0-9a-fA-F]{40}$/.test(trimmed) && isAddress(trimmed)) {
    return { ecosystem: 'evm', normalized: getAddress(trimmed) }
  }

  if (trimmed.toLowerCase().startsWith('cosmos1')) {
    try {
      const decoded = fromBech32(trimmed, 256)
      if (decoded.prefix === 'cosmos' && decoded.data.length >= 20) {
        return { ecosystem: 'cosmos', normalized: trimmed }
      }
    } catch {
      return null
    }
  }

  try {
    const pubkey = new PublicKey(trimmed)
    if (pubkey.toBytes().length === 32) {
      return { ecosystem: 'solana', normalized: pubkey.toBase58() }
    }
  } catch {
    return null
  }

  return null
}

export type ScanClassification = 'eoa' | 'eip7702' | 'contract' | 'solana' | 'cosmos'
export type ScanChipTone = 'down' | 'warn' | 'up' | 'plain'

export interface ChainScanResult {
  id: string
  ecosystem: Ecosystem
  chainId?: number
  chainKey: string
  chainName: string
  dotColor: string
  address: string
  classification?: ScanClassification
  delegateAddress?: string
  exposed: boolean
  funded: boolean
  statusLabel: string
  chipTone: ScanChipTone
  explanation: string
  balanceRaw: bigint
  balanceFormatted: string
  unit: 'ETH' | 'SOL' | 'ATOM'
  activityLabel: string
  tokenAccounts?: number
  error?: string
}

export interface UsdPrices {
  ETH: number
  SOL: number
  ATOM: number
}

let cachedPrices: { prices: UsdPrices; fetchedAt: number } | null = null

export async function fetchUsdPrices(): Promise<UsdPrices | null> {
  if (cachedPrices && Date.now() - cachedPrices.fetchedAt < PRICE_CACHE_MS) {
    return cachedPrices.prices
  }
  try {
    const res = await fetchWithTimeout(
      'https://api.coingecko.com/api/v3/simple/price?ids=ethereum,solana,cosmos&vs_currencies=usd',
      { label: 'CoinGecko price feed', timeoutMs: 5000 },
    )
    if (!res.ok) {
      return null
    }
    const json = (await res.json()) as {
      ethereum?: { usd?: number }
      solana?: { usd?: number }
      cosmos?: { usd?: number }
    }
    const eth = json.ethereum?.usd
    const sol = json.solana?.usd
    const atom = json.cosmos?.usd
    if (typeof eth !== 'number' || typeof sol !== 'number' || typeof atom !== 'number') {
      return null
    }
    const prices = { ETH: eth, SOL: sol, ATOM: atom }
    cachedPrices = { prices, fetchedAt: Date.now() }
    return prices
  } catch {
    return null
  }
}

export function classifyEvmBytecode(
  code: string | undefined,
  nonce: number,
): {
  classification: 'eoa' | 'eip7702' | 'contract'
  delegateAddress?: string
  exposed: boolean
  statusLabel: string
  explanation: string
} {
  if (!code || code === '0x') {
    if (nonce > 0) {
      return {
        classification: 'eoa',
        exposed: true,
        statusLabel: 'Public key exposed',
        explanation:
          'This address has signed at least one transaction, so its secp256k1 public key is recoverable on-chain.',
      }
    }
    return {
      classification: 'eoa',
      exposed: false,
      statusLabel: 'Not yet exposed',
      explanation: 'No outbound transactions yet; its public key has not been published on-chain.',
    }
  }

  const lower = code.toLowerCase()
  if (lower.startsWith('0xef0100') && lower.length >= 48) {
    const delegateAddress = getAddress(`0x${lower.slice(8, 48)}`)
    const exposed = nonce > 0
    return {
      classification: 'eip7702',
      delegateAddress,
      exposed,
      statusLabel: exposed ? 'Public key exposed' : 'Not yet exposed',
      explanation: `EOA with EIP-7702 delegation to ${delegateAddress}.`,
    }
  }

  return {
    classification: 'contract',
    exposed: false,
    statusLabel: 'Has no key itself',
    explanation: 'Smart contract account; inspect its owner, admin, or multisig controllers.',
  }
}

export async function scanEvmChain(chainId: number, address: string): Promise<ChainScanResult> {
  const cfg = EVM_CHAINS.find((c) => c.id === chainId)
  if (!cfg) {
    throw new Error(`Unsupported EVM chain ${chainId}`)
  }

  const client = getEvmPublicClient(chainId)
  if (!client) {
    return {
      id: cfg.caip2,
      ecosystem: 'evm',
      chainId: cfg.id,
      chainKey: cfg.key,
      chainName: cfg.name,
      dotColor: cfg.dotColor,
      address,
      exposed: false,
      funded: false,
      statusLabel: 'Unavailable',
      chipTone: 'plain',
      explanation: `No RPC configured for ${cfg.name}.`,
      balanceRaw: 0n,
      balanceFormatted: '0 ETH',
      unit: 'ETH',
      activityLabel: '—',
      error: `Couldn't reach ${cfg.name}.`,
    }
  }

  try {
    const addr = getAddress(address) as Address
    const [code, nonce, balance] = await withTimeout(
      Promise.all([
        client.getCode({ address: addr }),
        client.getTransactionCount({ address: addr }),
        client.getBalance({ address: addr }),
      ]),
      cfg.name,
    )

    const classified = classifyEvmBytecode(code, nonce)
    const funded = balance > 0n
    let chipTone: ScanChipTone = 'up'
    if (classified.classification === 'contract') {
      chipTone = 'plain'
    } else if (classified.exposed) {
      chipTone = funded ? 'down' : 'warn'
    }

    return {
      id: cfg.caip2,
      ecosystem: 'evm',
      chainId: cfg.id,
      chainKey: cfg.key,
      chainName: cfg.name,
      dotColor: cfg.dotColor,
      address: addr,
      classification: classified.classification,
      delegateAddress: classified.delegateAddress,
      exposed: classified.exposed,
      funded,
      statusLabel: classified.statusLabel,
      chipTone,
      explanation: classified.explanation,
      balanceRaw: balance,
      balanceFormatted: `${formatBigIntUnits(balance, 18, 4)} ETH`,
      unit: 'ETH',
      activityLabel: `Nonce ${nonce}`,
    }
  } catch {
    return {
      id: cfg.caip2,
      ecosystem: 'evm',
      chainId: cfg.id,
      chainKey: cfg.key,
      chainName: cfg.name,
      dotColor: cfg.dotColor,
      address,
      exposed: false,
      funded: false,
      statusLabel: 'Error',
      chipTone: 'plain',
      explanation: `Couldn't reach ${cfg.name}.`,
      balanceRaw: 0n,
      balanceFormatted: '—',
      unit: 'ETH',
      activityLabel: '—',
      error: `Couldn't reach ${cfg.name}.`,
    }
  }
}

function countNonZeroTokenAccounts(
  accounts: Awaited<ReturnType<Connection['getParsedTokenAccountsByOwner']>>,
): number {
  let count = 0
  for (const item of accounts.value) {
    const parsed = item.account.data.parsed as
      { info?: { tokenAmount?: { amount?: string; uiAmount?: number | null } } } | undefined
    const amountStr = parsed?.info?.tokenAmount?.amount
    const uiAmount = parsed?.info?.tokenAmount?.uiAmount
    if ((typeof uiAmount === 'number' && uiAmount > 0) || (amountStr && amountStr !== '0')) {
      count += 1
    }
  }
  return count
}

export async function scanSolanaAddress(address: string): Promise<ChainScanResult> {
  const connection = getSolanaConnection()
  const pubkey = new PublicKey(address)

  try {
    const [lamports, splTokens, t22Tokens, sigs] = await withTimeout(
      Promise.all([
        connection.getBalance(pubkey),
        connection
          .getParsedTokenAccountsByOwner(pubkey, { programId: SPL_TOKEN_PROGRAM })
          .catch(() => null),
        connection
          .getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_2022_PROGRAM })
          .catch(() => null),
        connection.getSignaturesForAddress(pubkey, { limit: 1 }),
      ]),
      SOLANA_CHAIN.name,
    )

    const tokenIndexed = splTokens !== null || t22Tokens !== null
    const tokenAccounts =
      (splTokens ? countNonZeroTokenAccounts(splTokens) : 0) +
      (t22Tokens ? countNonZeroTokenAccounts(t22Tokens) : 0)
    const balanceRaw = BigInt(lamports)
    const funded = balanceRaw > 0n || tokenAccounts > 0

    return {
      id: SOLANA_CHAIN.caip2,
      ecosystem: 'solana',
      chainKey: SOLANA_CHAIN.key,
      chainName: SOLANA_CHAIN.name,
      dotColor: SOLANA_CHAIN.dotColor,
      address: pubkey.toBase58(),
      classification: 'solana',
      exposed: true,
      funded,
      statusLabel: 'Public key exposed',
      chipTone: funded ? 'down' : 'warn',
      explanation: 'A Solana address is its Ed25519 public key, so it is public from the start.',
      balanceRaw,
      balanceFormatted: `${formatBigIntUnits(balanceRaw, 9, 4)} SOL`,
      unit: 'SOL',
      activityLabel: tokenIndexed
        ? `${tokenAccounts} token acct${tokenAccounts === 1 ? '' : 's'} · ${sigs.length > 0 ? 'Active' : 'No tx'}`
        : sigs.length > 0
          ? 'Active'
          : 'No tx',
      tokenAccounts: tokenIndexed ? tokenAccounts : undefined,
    }
  } catch {
    return {
      id: SOLANA_CHAIN.caip2,
      ecosystem: 'solana',
      chainKey: SOLANA_CHAIN.key,
      chainName: SOLANA_CHAIN.name,
      dotColor: SOLANA_CHAIN.dotColor,
      address,
      exposed: true,
      funded: false,
      statusLabel: 'Error',
      chipTone: 'plain',
      explanation: `Couldn't reach ${SOLANA_CHAIN.name}.`,
      balanceRaw: 0n,
      balanceFormatted: '—',
      unit: 'SOL',
      activityLabel: '—',
      error: `Couldn't reach ${SOLANA_CHAIN.name}.`,
    }
  }
}

export async function scanCosmosAddress(address: string): Promise<ChainScanResult> {
  if (!env.cosmosRest) {
    return {
      id: COSMOS_CHAIN.caip2,
      ecosystem: 'cosmos',
      chainKey: COSMOS_CHAIN.key,
      chainName: COSMOS_CHAIN.name,
      dotColor: COSMOS_CHAIN.dotColor,
      address,
      exposed: false,
      funded: false,
      statusLabel: 'Unavailable',
      chipTone: 'plain',
      explanation: 'Cosmos REST endpoint is not configured.',
      balanceRaw: 0n,
      balanceFormatted: '0 ATOM',
      unit: 'ATOM',
      activityLabel: '—',
      error: `Couldn't reach ${COSMOS_CHAIN.name}.`,
    }
  }

  const base = env.cosmosRest.replace(/\/$/, '')

  try {
    const [accountRes, balRes] = await Promise.all([
      fetchWithTimeout(`${base}/cosmos/auth/v1beta1/accounts/${address}`, {
        label: COSMOS_CHAIN.name,
        timeoutMs: READ_TIMEOUT_MS,
      }),
      fetchWithTimeout(`${base}/cosmos/bank/v1beta1/balances/${address}`, {
        label: COSMOS_CHAIN.name,
        timeoutMs: READ_TIMEOUT_MS,
      }),
    ])

    let uatom = 0n
    if (balRes.ok) {
      const balJson = (await balRes.json()) as {
        balances?: Array<{ denom?: string; amount?: string }>
      }
      const entry = balJson.balances?.find((b) => b.denom === 'uatom')
      if (entry?.amount && /^\d+$/.test(entry.amount)) {
        uatom = BigInt(entry.amount)
      }
    }

    const funded = uatom > 0n

    if (accountRes.status === 404) {
      return {
        id: COSMOS_CHAIN.caip2,
        ecosystem: 'cosmos',
        chainKey: COSMOS_CHAIN.key,
        chainName: COSMOS_CHAIN.name,
        dotColor: COSMOS_CHAIN.dotColor,
        address,
        classification: 'cosmos',
        exposed: false,
        funded,
        statusLabel: 'Account not on chain yet',
        chipTone: 'up',
        explanation: 'Account has not appeared on Cosmos Hub yet; no public key is published.',
        balanceRaw: uatom,
        balanceFormatted: `${formatBigIntUnits(uatom, 6, 4)} ATOM`,
        unit: 'ATOM',
        activityLabel: 'No account record',
      }
    }

    if (!accountRes.ok) {
      throw new RpcHttpError(COSMOS_CHAIN.name, accountRes.status)
    }

    const accJson = (await accountRes.json()) as {
      account?: {
        pub_key?: unknown
        sequence?: string
        base_account?: { pub_key?: unknown; sequence?: string }
      }
    }
    const pubKey = accJson.account?.pub_key ?? accJson.account?.base_account?.pub_key ?? null
    const sequence = accJson.account?.sequence ?? accJson.account?.base_account?.sequence ?? '0'
    const exposed = pubKey !== null && pubKey !== undefined

    return {
      id: COSMOS_CHAIN.caip2,
      ecosystem: 'cosmos',
      chainKey: COSMOS_CHAIN.key,
      chainName: COSMOS_CHAIN.name,
      dotColor: COSMOS_CHAIN.dotColor,
      address,
      classification: 'cosmos',
      exposed,
      funded,
      statusLabel: exposed ? 'Public key exposed' : 'Not yet exposed',
      chipTone: exposed ? (funded ? 'down' : 'warn') : 'up',
      explanation: exposed
        ? 'An on-chain public key is registered on this Cosmos Hub account.'
        : 'Account exists without a published secp256k1 public key yet.',
      balanceRaw: uatom,
      balanceFormatted: `${formatBigIntUnits(uatom, 6, 4)} ATOM`,
      unit: 'ATOM',
      activityLabel: `Sequence ${sequence}`,
    }
  } catch {
    return {
      id: COSMOS_CHAIN.caip2,
      ecosystem: 'cosmos',
      chainKey: COSMOS_CHAIN.key,
      chainName: COSMOS_CHAIN.name,
      dotColor: COSMOS_CHAIN.dotColor,
      address,
      exposed: false,
      funded: false,
      statusLabel: 'Error',
      chipTone: 'plain',
      explanation: `Couldn't reach ${COSMOS_CHAIN.name}.`,
      balanceRaw: 0n,
      balanceFormatted: '—',
      unit: 'ATOM',
      activityLabel: '—',
      error: `Couldn't reach ${COSMOS_CHAIN.name}.`,
    }
  }
}

export interface ScoreSummary {
  score: number
  note: string
  totalUsd: number | null
  exposedUsd: number | null
}

function toCoinUnits(raw: bigint, unit: 'ETH' | 'SOL' | 'ATOM'): number {
  const decimals = unit === 'ETH' ? 18 : unit === 'SOL' ? 9 : 6
  return Number(raw) / 10 ** decimals
}

export function computeExposureScore(
  results: ChainScanResult[],
  prices: UsdPrices | null,
): ScoreSummary {
  const valid = results.filter((r) => !r.error)
  const funded = valid.filter((r) => r.funded)

  if (funded.length === 0) {
    return {
      score: 100,
      note: 'Nothing at risk right now',
      totalUsd: prices ? 0 : null,
      exposedUsd: prices ? 0 : null,
    }
  }

  if (prices) {
    let totalUsd = 0
    let exposedUsd = 0
    for (const row of valid) {
      const usd = toCoinUnits(row.balanceRaw, row.unit) * prices[row.unit]
      totalUsd += usd
      if (row.exposed) {
        exposedUsd += usd
      }
    }
    if (totalUsd > 0) {
      const score = Math.max(0, Math.min(100, 100 - Math.round((100 * exposedUsd) / totalUsd)))
      return {
        score,
        note:
          score === 100
            ? 'No funded key exposure detected'
            : `${Math.round((100 * exposedUsd) / totalUsd)}% of scanned value sits behind an exposed key`,
        totalUsd,
        exposedUsd,
      }
    }
  }

  const exposedFunded = funded.filter((r) => r.exposed).length
  const score = Math.max(0, Math.min(100, 100 - Math.round((100 * exposedFunded) / funded.length)))
  return {
    score,
    note:
      exposedFunded === 0
        ? 'No funded key exposure detected'
        : `${exposedFunded} of ${funded.length} funded chains have an exposed public key`,
    totalUsd: null,
    exposedUsd: null,
  }
}

import { log } from '../lib/log'

export interface EnvConfig {
  siteUrl: string | null
  ethRpc: string | null
  baseRpc: string | null
  arbRpc: string | null
  opRpc: string | null
  rhRpc: string | null
  rhExplorer: string | null
  solanaRpc: string | null
  cosmosRpc: string | null
  cosmosRest: string | null
  feeEvmWei: bigint | null
  feeSolLamports: bigint | null
  feeCosmos: string | null
  feeCosmosUatom: bigint | null
}

function readTrimmed(source: Record<string, unknown>, key: string): string | null {
  const raw = source[key]
  if (typeof raw !== 'string') {
    return null
  }
  const trimmed = raw.trim()
  return trimmed.length > 0 ? trimmed : null
}

function parseOptionalUrl(source: Record<string, unknown>, key: string): string | null {
  const value = readTrimmed(source, key)
  if (value === null) {
    return null
  }
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      log.warn(`Ignoring ${key}: expected http or https URL`)
      return null
    }
    return value
  } catch {
    log.warn(`Ignoring ${key}: invalid URL`)
    return null
  }
}

function parseOptionalBigInt(source: Record<string, unknown>, key: string): bigint | null {
  const value = readTrimmed(source, key)
  if (value === null) {
    return null
  }
  if (!/^\d+$/.test(value)) {
    log.warn(`Ignoring ${key}: expected non-negative integer`)
    return null
  }
  return BigInt(value)
}

export function parseEnv(source: Record<string, unknown>): EnvConfig {
  return {
    siteUrl: parseOptionalUrl(source, 'VITE_SITE_URL'),
    ethRpc: parseOptionalUrl(source, 'VITE_ETH_RPC'),
    baseRpc: parseOptionalUrl(source, 'VITE_BASE_RPC'),
    arbRpc: parseOptionalUrl(source, 'VITE_ARB_RPC'),
    opRpc: parseOptionalUrl(source, 'VITE_OP_RPC'),
    rhRpc: parseOptionalUrl(source, 'VITE_RH_RPC'),
    rhExplorer: parseOptionalUrl(source, 'VITE_RH_EXPLORER'),
    solanaRpc: parseOptionalUrl(source, 'VITE_SOLANA_RPC'),
    cosmosRpc: parseOptionalUrl(source, 'VITE_COSMOS_RPC'),
    cosmosRest: parseOptionalUrl(source, 'VITE_COSMOS_REST'),
    feeEvmWei: parseOptionalBigInt(source, 'VITE_FEE_EVM_WEI'),
    feeSolLamports: parseOptionalBigInt(source, 'VITE_FEE_SOL_LAMPORTS'),
    feeCosmos: readTrimmed(source, 'VITE_FEE_COSMOS'),
    feeCosmosUatom: parseOptionalBigInt(source, 'VITE_FEE_COSMOS_UATOM'),
  }
}

export const env: EnvConfig = parseEnv(import.meta.env)

import { fromBech32 } from '@cosmjs/encoding'
import { PublicKey } from '@solana/web3.js'
import { getAddress } from 'viem'
import { env } from '../config/env'
import { log } from '../lib/log'

export const DEFAULT_FEE_EVM_WEI = 400_000_000_000_000n
export const DEFAULT_FEE_SOL_LAMPORTS = 5_000_000n
export const MIN_SOL_RENT_EXEMPT_LAMPORTS = 890_880n
export const DEFAULT_FEE_COSMOS_UATOM = 100_000n

// Normalise before checksumming so a casing typo can never crash startup.
export const FEE_RECIPIENT_EVM = getAddress(
  '0xf7674b8997D45E483400A0c725d6FF75CCaA45Ca'.toLowerCase(),
)
export const FEE_RECIPIENT_SOLANA = new PublicKey('4LNxsnc3UEnsHi5BmYux3wr6tQsHZcqpSi7WN11tg86U')

function parseCosmosFeeRecipient(raw: string | null): string | null {
  if (!raw) {
    return null
  }
  try {
    const decoded = fromBech32(raw, 256)
    if (decoded.prefix !== 'cosmos' || decoded.data.length < 20) {
      log.warn('Ignoring VITE_FEE_COSMOS: expected a valid cosmos1... bech32 address')
      return null
    }
    return raw
  } catch {
    log.warn('Ignoring VITE_FEE_COSMOS: invalid bech32 address')
    return null
  }
}

export const FEE_RECIPIENT_COSMOS: string | null = parseCosmosFeeRecipient(env.feeCosmos)

export const FEE_EVM_WEI: bigint = env.feeEvmWei ?? DEFAULT_FEE_EVM_WEI

export const FEE_SOL_LAMPORTS: bigint = (() => {
  if (env.feeSolLamports === null) {
    return DEFAULT_FEE_SOL_LAMPORTS
  }
  if (env.feeSolLamports < MIN_SOL_RENT_EXEMPT_LAMPORTS) {
    log.warn('VITE_FEE_SOL_LAMPORTS below Solana rent-exempt minimum; using default 5000000')
    return DEFAULT_FEE_SOL_LAMPORTS
  }
  return env.feeSolLamports
})()

export const FEE_COSMOS_UATOM: bigint = env.feeCosmosUatom ?? DEFAULT_FEE_COSMOS_UATOM

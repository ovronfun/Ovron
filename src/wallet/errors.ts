import { log } from '../lib/log'
import type { Ecosystem } from './types'

export class WalletMissingProviderError extends Error {
  readonly code = 'NO_PROVIDER'
  readonly ecosystem: Ecosystem

  constructor(ecosystem: Ecosystem) {
    super(`No provider for ${ecosystem}`)
    this.name = 'WalletMissingProviderError'
    this.ecosystem = ecosystem
  }
}

export class NetworkAddFailedError extends Error {
  readonly code = 4902

  constructor(message = 'Failed to add EVM network') {
    super(message)
    this.name = 'NetworkAddFailedError'
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function readErrorCode(error: unknown): number | string | null {
  const rec = asRecord(error)
  if (!rec) {
    return null
  }
  if (typeof rec.code === 'number' || typeof rec.code === 'string') {
    return rec.code
  }
  const cause = asRecord(rec.cause)
  if (cause && (typeof cause.code === 'number' || typeof cause.code === 'string')) {
    return cause.code
  }
  return null
}

function readErrorName(error: unknown): string {
  const rec = asRecord(error)
  return rec && typeof rec.name === 'string' ? rec.name : ''
}

function readErrorMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error
  }
  const rec = asRecord(error)
  return rec && typeof rec.message === 'string' ? rec.message : ''
}

export function toUserMessage(error: unknown, ecosystem: Ecosystem): string {
  const code = readErrorCode(error)
  const name = readErrorName(error)
  const message = readErrorMessage(error)
  const lower = message.toLowerCase()

  if (name === 'RpcTimeoutError' || name === 'TimeoutError') {
    return 'Request timed out. Please check your connection and try again.'
  }

  if (name === 'TransactionExpiredBlockheightExceededError') {
    return "The network didn't include it in time. Nothing was charged. Try again."
  }

  if (message.startsWith('Simulation failed:')) {
    return message
  }

  if (ecosystem === 'evm') {
    if (error instanceof WalletMissingProviderError || code === 'NO_PROVIDER') {
      return "MetaMask isn't installed in this browser."
    }
    if (code === 4001 || name === 'UserRejectedRequestError') {
      return 'Request cancelled in MetaMask.'
    }
    if (code === -32002) {
      return 'MetaMask already has a request open. Open the extension to finish it.'
    }
    if (error instanceof NetworkAddFailedError || code === 4902) {
      return "Couldn't add this network to MetaMask."
    }
  }

  if (ecosystem === 'solana') {
    if (name === 'WalletNotReadyError') {
      return "That wallet isn't installed."
    }
    if (name === 'WalletConnectionError' && lower.includes('rejected')) {
      return 'Connection cancelled in your wallet.'
    }
  }

  if (ecosystem === 'cosmos') {
    if (error instanceof WalletMissingProviderError || code === 'NO_PROVIDER') {
      return "Keplr isn't installed in this browser."
    }
    if (lower.includes('request rejected')) {
      return 'Request cancelled in Keplr.'
    }
  }

  log.error(`Unhandled ${ecosystem} wallet error`, error)
  return 'Something went wrong connecting. Please try again.'
}

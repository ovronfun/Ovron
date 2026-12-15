import { safeStorage } from '../wallet/storage'

const RECEIPTS_STORAGE_KEY = 'ovron.receipts'
const MAX_RECEIPTS = 50

export interface AnchorReceipt {
  format: 'ovron-anchor'
  version: 1
  caip2: string
  networkName: string
  wallet: string
  txHash?: string
  cosmosSignature?: string
  commitment: string
  publicKey: string
  pqSignature: string
  message: string
  fingerprint: string
  explorerUrl?: string
  fee: {
    amount: string
    unit: string
    recipient: string | null
  }
  createdAt: string
}

function isAnchorReceipt(value: unknown): value is AnchorReceipt {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const obj = value as Partial<AnchorReceipt>
  return (
    obj.format === 'ovron-anchor' &&
    obj.version === 1 &&
    typeof obj.caip2 === 'string' &&
    typeof obj.wallet === 'string' &&
    typeof obj.commitment === 'string' &&
    typeof obj.publicKey === 'string' &&
    typeof obj.pqSignature === 'string' &&
    typeof obj.message === 'string' &&
    typeof obj.createdAt === 'string'
  )
}

export function loadReceipts(): AnchorReceipt[] {
  const raw = safeStorage.get(RECEIPTS_STORAGE_KEY)
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter(isAnchorReceipt).slice(0, MAX_RECEIPTS)
  } catch {
    return []
  }
}

export function saveReceipt(receipt: AnchorReceipt): AnchorReceipt[] {
  const existing = loadReceipts()
  const next = [receipt, ...existing].slice(0, MAX_RECEIPTS)
  safeStorage.set(RECEIPTS_STORAGE_KEY, JSON.stringify(next))
  return next
}

import { keccak_256 } from '@noble/hashes/sha3.js'

const utf8Encoder = new TextEncoder()

export function utf8ToBytes(value: string): Uint8Array {
  return utf8Encoder.encode(value)
}

export function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

export function bytesToHex(bytes: Uint8Array, prefix = true): `0x${string}` | string {
  let hex = ''
  for (let i = 0; i < bytes.length; i += 1) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0')
  }
  return prefix ? (`0x${hex}` as `0x${string}`) : hex
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...slice)
  }
  return btoa(binary)
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  }
  return diff === 0
}

export function computeFingerprintBytes(publicKey: Uint8Array): Uint8Array {
  return keccak_256(publicKey).slice(0, 8)
}

export function computeFingerprint(publicKey: Uint8Array): string {
  const bytes = computeFingerprintBytes(publicKey)
  const raw = bytesToHex(bytes, false)
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`
}

export interface CommitmentInput {
  publicKey: Uint8Array
  walletAddress: string
  caip2: string
}

export function computeAnchorCommitment({ publicKey, walletAddress, caip2 }: CommitmentInput): {
  bytes: Uint8Array
  hex: `0x${string}`
} {
  const payload = concatBytes([
    utf8ToBytes('ovron:anchor:v1'),
    publicKey,
    utf8ToBytes(walletAddress.toLowerCase()),
    utf8ToBytes(caip2),
  ])
  const bytes = keccak_256(payload)
  return {
    bytes,
    hex: bytesToHex(bytes, true) as `0x${string}`,
  }
}

export interface BindingMessageInput {
  walletAddress: string
  caip2: string
  commitmentHex: string
  issuedIso: string
}

export function formatBindingMessage({
  walletAddress,
  caip2,
  commitmentHex,
  issuedIso,
}: BindingMessageInput): string {
  return [
    'Ovron anchor v1',
    `wallet: ${walletAddress}`,
    `chain: ${caip2}`,
    `commitment: ${commitmentHex}`,
    `issued: ${issuedIso}`,
  ].join('\n')
}

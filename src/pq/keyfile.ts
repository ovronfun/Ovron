import { base64ToBytes, bytesToBase64, computeFingerprint, utf8ToBytes } from './commitment'

export const KEYFILE_PBKDF2_ITERATIONS = 600_000
export const MIN_PASSPHRASE_LENGTH = 12

export interface OvronKeyfile {
  format: 'ovron-keyfile'
  version: 1
  algo: 'ML-DSA-65'
  publicKey: string
  fingerprint: string
  kdf: {
    name: 'PBKDF2'
    hash: 'SHA-256'
    iterations: number
    salt: string
  }
  cipher: {
    name: 'AES-GCM'
    iv: string
  }
  ciphertext: string
  createdAt: string
}

export interface PassphraseStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  valid: boolean
}

export function evaluatePassphraseStrength(passphrase: string): PassphraseStrength {
  if (passphrase.length === 0) {
    return { score: 0, label: 'Enter a passphrase', valid: false }
  }

  let classes = 0
  if (/[a-z]/.test(passphrase)) classes += 1
  if (/[A-Z]/.test(passphrase)) classes += 1
  if (/[0-9]/.test(passphrase)) classes += 1
  if (/[^a-zA-Z0-9]/.test(passphrase)) classes += 1

  const valid = passphrase.length >= MIN_PASSPHRASE_LENGTH
  if (!valid) {
    return { score: 1, label: 'Too short (min 12 chars)', valid: false }
  }

  if (passphrase.length >= 18 && classes >= 3) {
    return { score: 4, label: 'Strong', valid: true }
  }
  if (passphrase.length >= 14 && classes >= 2) {
    return { score: 3, label: 'Good', valid: true }
  }
  return { score: 2, label: 'Fair', valid: true }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(utf8ToBytes(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey'],
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      iterations,
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  )
}

export async function encryptSeedToKeyfile(params: {
  seed: Uint8Array
  publicKey: Uint8Array
  passphrase: string
  createdAt?: string
}): Promise<OvronKeyfile> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const aesKey = await deriveAesKey(params.passphrase, salt, KEYFILE_PBKDF2_ITERATIONS, ['encrypt'])

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(params.seed),
  )

  return {
    format: 'ovron-keyfile',
    version: 1,
    algo: 'ML-DSA-65',
    publicKey: bytesToBase64(params.publicKey),
    fingerprint: computeFingerprint(params.publicKey),
    kdf: {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: KEYFILE_PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
    },
    cipher: {
      name: 'AES-GCM',
      iv: bytesToBase64(iv),
    },
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    createdAt: params.createdAt ?? new Date().toISOString(),
  }
}

export function parseKeyfileJson(raw: string): OvronKeyfile {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Wrong passphrase or damaged keyfile.')
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Wrong passphrase or damaged keyfile.')
  }

  const kf = parsed as Partial<OvronKeyfile>
  if (
    kf.format !== 'ovron-keyfile' ||
    kf.version !== 1 ||
    kf.algo !== 'ML-DSA-65' ||
    typeof kf.publicKey !== 'string' ||
    typeof kf.fingerprint !== 'string' ||
    typeof kf.ciphertext !== 'string' ||
    kf.kdf?.name !== 'PBKDF2' ||
    kf.kdf?.hash !== 'SHA-256' ||
    typeof kf.kdf?.iterations !== 'number' ||
    kf.kdf.iterations < 1 ||
    typeof kf.kdf?.salt !== 'string' ||
    kf.cipher?.name !== 'AES-GCM' ||
    typeof kf.cipher?.iv !== 'string'
  ) {
    throw new Error('Wrong passphrase or damaged keyfile.')
  }

  return kf as OvronKeyfile
}

export async function decryptKeyfileToSeed(
  keyfile: OvronKeyfile,
  passphrase: string,
): Promise<Uint8Array> {
  try {
    const salt = base64ToBytes(keyfile.kdf.salt)
    const iv = base64ToBytes(keyfile.cipher.iv)
    const ciphertext = base64ToBytes(keyfile.ciphertext)
    const aesKey = await deriveAesKey(passphrase, salt, keyfile.kdf.iterations, ['decrypt'])

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(ciphertext),
    )

    const seed = new Uint8Array(decrypted)
    if (seed.length !== 32) {
      throw new Error('Invalid seed length')
    }
    return seed
  } catch {
    throw new Error('Wrong passphrase or damaged keyfile.')
  }
}

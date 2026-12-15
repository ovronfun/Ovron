import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import { describe, expect, it } from 'vitest'
import {
  computeAnchorCommitment,
  computeFingerprint,
  concatBytes,
  formatBindingMessage,
  utf8ToBytes,
} from './commitment'
import { decryptKeyfileToSeed, encryptSeedToKeyfile, parseKeyfileJson } from './keyfile'
import { handleWorkerRequest } from './worker'

describe('ML-DSA-65 and commitment', () => {
  it('completes ML-DSA-65 keygen, sign, and verify round trip and rejects tampered message', () => {
    const seed = new Uint8Array(32).fill(7)
    const keys = ml_dsa65.keygen(seed)
    expect(keys.publicKey.length).toBe(1952)

    const msg = utf8ToBytes('ovron post-quantum authority test')
    const sig = ml_dsa65.sign(msg, keys.secretKey)
    expect(sig.length).toBe(3309)

    expect(ml_dsa65.verify(sig, msg, keys.publicKey)).toBe(true)

    const tampered = utf8ToBytes('ovron post-quantum authority TAMPERED')
    expect(ml_dsa65.verify(sig, tampered, keys.publicKey)).toBe(false)
  })

  it('computes commitment matching fixed keccak256 formula and normalizes wallet casing', () => {
    const pk = new Uint8Array([1, 2, 3, 4])
    const caip2 = 'eip155:1'
    const lower = computeAnchorCommitment({
      publicKey: pk,
      walletAddress: '0xf7674b8997d45e483400a0c725d6ff75ccaa45ca',
      caip2,
    })
    const mixed = computeAnchorCommitment({
      publicKey: pk,
      walletAddress: '0xf7674b8997D45E483400A0c725d6FF75CCaA45Ca',
      caip2,
    })

    const expected = keccak_256(
      concatBytes([
        utf8ToBytes('ovron:anchor:v1'),
        pk,
        utf8ToBytes('0xf7674b8997d45e483400a0c725d6ff75ccaa45ca'),
        utf8ToBytes(caip2),
      ]),
    )

    expect(lower.bytes).toEqual(expected)
    expect(mixed.hex).toBe(lower.hex)
    expect(lower.bytes.length).toBe(32)
    expect(computeFingerprint(pk)).toMatch(/^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/)

    const binding = formatBindingMessage({
      walletAddress: '0xf7674b8997D45E483400A0c725d6FF75CCaA45Ca',
      caip2,
      commitmentHex: lower.hex,
      issuedIso: '2026-12-08T00:00:00.000Z',
    })
    expect(binding).toContain('Ovron anchor v1')
    expect(binding).toContain(`commitment: ${lower.hex}`)
  })

  it('encrypts and decrypts a 32-byte seed keyfile and rejects wrong passphrases', async () => {
    const seed = crypto.getRandomValues(new Uint8Array(32))
    const { publicKey } = ml_dsa65.keygen(seed)

    const keyfile = await encryptSeedToKeyfile({
      seed,
      publicKey,
      passphrase: 'correct-horse-battery-staple',
    })

    expect(keyfile.format).toBe('ovron-keyfile')
    expect(keyfile.kdf.iterations).toBe(600_000)

    const parsed = parseKeyfileJson(JSON.stringify(keyfile))
    const decrypted = await decryptKeyfileToSeed(parsed, 'correct-horse-battery-staple')
    expect(decrypted).toEqual(seed)

    await expect(decryptKeyfileToSeed(parsed, 'wrong-passphrase-123')).rejects.toThrow(
      'Wrong passphrase or damaged keyfile.',
    )
  }, 20000)

  it('wipes secret state on worker lock', () => {
    const seed = new Uint8Array(32).fill(9)
    const gen = handleWorkerRequest({ id: 1, type: 'generate', seed })
    expect(gen.ok).toBe(true)

    const signed = handleWorkerRequest({ id: 2, type: 'sign', message: utf8ToBytes('hello') })
    expect(signed.ok).toBe(true)

    const locked = handleWorkerRequest({ id: 3, type: 'lock' })
    expect(locked.ok).toBe(true)

    const signedAfterLock = handleWorkerRequest({
      id: 4,
      type: 'sign',
      message: utf8ToBytes('hello'),
    })
    expect(signedAfterLock.ok).toBe(false)
  })
})

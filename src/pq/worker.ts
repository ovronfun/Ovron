import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js'
import { computeFingerprint, equalBytes } from './commitment'
import type { WorkerRequest, WorkerResponse } from './workerProtocol'

let activeSeed: Uint8Array | null = null
let activeSecretKey: Uint8Array | null = null
let activePublicKey: Uint8Array | null = null

function wipeActive(): void {
  activeSeed?.fill(0)
  activeSecretKey?.fill(0)
  activeSeed = null
  activeSecretKey = null
  activePublicKey = null
}

export function handleWorkerRequest(req: WorkerRequest): WorkerResponse {
  try {
    switch (req.type) {
      case 'generate': {
        wipeActive()
        const keys = ml_dsa65.keygen(req.seed)
        activeSeed = req.seed
        activeSecretKey = keys.secretKey
        activePublicKey = keys.publicKey
        return {
          id: req.id,
          ok: true,
          type: 'generate',
          publicKey: keys.publicKey,
          fingerprint: computeFingerprint(keys.publicKey),
        }
      }

      case 'unlock': {
        const keys = ml_dsa65.keygen(req.seed)
        if (req.expectedPublicKey && !equalBytes(keys.publicKey, req.expectedPublicKey)) {
          req.seed.fill(0)
          keys.secretKey.fill(0)
          return {
            id: req.id,
            ok: false,
            error: 'Wrong passphrase or damaged keyfile.',
          }
        }
        wipeActive()
        activeSeed = req.seed
        activeSecretKey = keys.secretKey
        activePublicKey = keys.publicKey
        return {
          id: req.id,
          ok: true,
          type: 'unlock',
          publicKey: keys.publicKey,
          fingerprint: computeFingerprint(keys.publicKey),
        }
      }

      case 'sign': {
        if (!activeSecretKey || !activePublicKey) {
          return {
            id: req.id,
            ok: false,
            error: 'Vault is locked. Create or import a post-quantum key first.',
          }
        }
        const signature = ml_dsa65.sign(req.message, activeSecretKey)
        return {
          id: req.id,
          ok: true,
          type: 'sign',
          signature,
        }
      }

      case 'verify': {
        const valid = ml_dsa65.verify(req.signature, req.message, req.publicKey)
        return {
          id: req.id,
          ok: true,
          type: 'verify',
          valid,
        }
      }

      case 'lock': {
        wipeActive()
        return { id: req.id, ok: true, type: 'lock' }
      }
    }
  } catch (error) {
    return {
      id: req.id,
      ok: false,
      error: error instanceof Error ? error.message : 'Post-quantum operation failed.',
    }
  }
}

if (typeof self !== 'undefined' && typeof document === 'undefined') {
  self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
    const response = handleWorkerRequest(event.data)
    self.postMessage(response)
  })
}

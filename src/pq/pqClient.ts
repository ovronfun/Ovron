import PqWorker from './worker.ts?worker'
import { handleWorkerRequest } from './worker'
import { useVaultStore } from './vaultStore'
import type { WorkerRequest, WorkerResponse } from './workerProtocol'

let workerInstance: Worker | null = null
let requestSeq = 0

type PendingEntry = {
  resolve: (value: WorkerResponse) => void
  reject: (reason: Error) => void
}

const pending = new Map<number, PendingEntry>()

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null
  }
  if (!workerInstance) {
    workerInstance = new PqWorker()
    workerInstance.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const response = event.data
      const entry = pending.get(response.id)
      if (!entry) {
        return
      }
      pending.delete(response.id)
      entry.resolve(response)
    })
    workerInstance.addEventListener('error', (event) => {
      const err = new Error(event.message || 'Post-quantum worker error')
      for (const entry of pending.values()) {
        entry.reject(err)
      }
      pending.clear()
    })
  }
  return workerInstance
}

function sendRequest<T extends WorkerRequest['type']>(
  payload: Omit<Extract<WorkerRequest, { type: T }>, 'id'>,
): Promise<Extract<WorkerResponse, { ok: true; type: T }>> {
  requestSeq += 1
  const id = requestSeq
  const request = { ...payload, id } as WorkerRequest

  const worker = getWorker()
  if (!worker) {
    const response = handleWorkerRequest(request)
    if (!response.ok) {
      return Promise.reject(new Error(response.error))
    }
    return Promise.resolve(response as Extract<WorkerResponse, { ok: true; type: T }>)
  }

  return new Promise((resolve, reject) => {
    pending.set(id, {
      resolve: (response) => {
        if (!response.ok) {
          reject(new Error(response.error))
          return
        }
        resolve(response as Extract<WorkerResponse, { ok: true; type: T }>)
      },
      reject,
    })
    worker.postMessage(request)
  })
}

export async function generateVaultKey(
  seed: Uint8Array,
): Promise<{ publicKey: Uint8Array; fingerprint: string }> {
  const res = await sendRequest<'generate'>({ type: 'generate', seed })
  useVaultStore.getState().setUnlocked(res.publicKey, res.fingerprint)
  return { publicKey: res.publicKey, fingerprint: res.fingerprint }
}

export async function unlockVaultFromSeed(
  seed: Uint8Array,
  expectedPublicKey?: Uint8Array,
): Promise<{ publicKey: Uint8Array; fingerprint: string }> {
  const res = await sendRequest<'unlock'>({ type: 'unlock', seed, expectedPublicKey })
  useVaultStore.getState().setUnlocked(res.publicKey, res.fingerprint)
  return { publicKey: res.publicKey, fingerprint: res.fingerprint }
}

export async function signWithVaultKey(message: Uint8Array): Promise<Uint8Array> {
  const res = await sendRequest<'sign'>({ type: 'sign', message })
  return res.signature
}

export async function verifyMlDsa65Signature(
  signature: Uint8Array,
  message: Uint8Array,
  publicKey: Uint8Array,
): Promise<boolean> {
  const res = await sendRequest<'verify'>({ type: 'verify', signature, message, publicKey })
  return res.valid
}

export async function lockVault(): Promise<void> {
  await sendRequest<'lock'>({ type: 'lock' })
  useVaultStore.getState().setLocked()
}

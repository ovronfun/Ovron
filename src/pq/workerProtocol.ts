export type WorkerRequest =
  | { id: number; type: 'generate'; seed: Uint8Array }
  | { id: number; type: 'unlock'; seed: Uint8Array; expectedPublicKey?: Uint8Array }
  | { id: number; type: 'sign'; message: Uint8Array }
  | {
      id: number
      type: 'verify'
      signature: Uint8Array
      message: Uint8Array
      publicKey: Uint8Array
    }
  | { id: number; type: 'lock' }

export type WorkerResponse =
  | { id: number; ok: true; type: 'generate'; publicKey: Uint8Array; fingerprint: string }
  | { id: number; ok: true; type: 'unlock'; publicKey: Uint8Array; fingerprint: string }
  | { id: number; ok: true; type: 'sign'; signature: Uint8Array }
  | { id: number; ok: true; type: 'verify'; valid: boolean }
  | { id: number; ok: true; type: 'lock' }
  | { id: number; ok: false; error: string }

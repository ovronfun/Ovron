export const READ_TIMEOUT_MS = 10_000
export const CONFIRM_TIMEOUT_MS = 180_000

/** Typed timeout failure for chain reads and confirmations. */
export class RpcTimeoutError extends Error {
  readonly label: string
  readonly timeoutMs: number

  constructor(label: string, timeoutMs: number) {
    super(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`)
    this.name = 'RpcTimeoutError'
    this.label = label
    this.timeoutMs = timeoutMs
  }
}

/** Typed HTTP status failure from an RPC or REST endpoint. */
export class RpcHttpError extends Error {
  readonly status: number
  readonly label: string

  constructor(label: string, status: number) {
    super(`${label} returned HTTP ${status}`)
    this.name = 'RpcHttpError'
    this.status = status
    this.label = label
  }
}

export interface TimedFetchOptions extends RequestInit {
  timeoutMs?: number
  label?: string
}

/** Perform fetch bounded by AbortSignal.timeout and normalized into RpcTimeoutError on expiry. */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  options: TimedFetchOptions = {},
): Promise<Response> {
  const {
    timeoutMs = READ_TIMEOUT_MS,
    label = 'RPC request',
    signal: externalSignal,
    ...init
  } = options

  let fallbackTimer: number | undefined
  let signal = externalSignal

  if (!signal) {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      signal = AbortSignal.timeout(timeoutMs)
    } else if (typeof AbortController !== 'undefined') {
      const controller = new AbortController()
      fallbackTimer = globalThis.setTimeout(
        () => controller.abort(),
        timeoutMs,
      ) as unknown as number
      signal = controller.signal
    }
  }

  try {
    return await fetch(input, { ...init, signal })
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError') &&
      !externalSignal?.aborted
    ) {
      throw new RpcTimeoutError(label, timeoutMs)
    }
    throw error
  } finally {
    if (fallbackTimer !== undefined) {
      globalThis.clearTimeout(fallbackTimer)
    }
  }
}

/** Bound an arbitrary RPC or confirmation promise by a maximum duration. */
export function withTimeout<T>(
  promise: Promise<T>,
  label: string,
  timeoutMs = READ_TIMEOUT_MS,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      reject(new RpcTimeoutError(label, timeoutMs))
    }, timeoutMs)

    promise.then(
      (value) => {
        globalThis.clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        globalThis.clearTimeout(timer)
        reject(error)
      },
    )
  })
}

/** Create a fetch adapter compatible with @solana/web3.js ConnectionConfig. */
export function createTimedRpcFetch(label: string, timeoutMs = READ_TIMEOUT_MS) {
  return (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
    fetchWithTimeout(input, { ...init, label, timeoutMs })
}

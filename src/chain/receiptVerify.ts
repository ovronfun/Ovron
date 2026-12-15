import { getAddress, hexToString, type Hash } from 'viem'
import { env } from '../config/env'
import { base64ToBytes, computeAnchorCommitment, utf8ToBytes } from '../pq/commitment'
import { verifyMlDsa65Signature } from '../pq/pqClient'
import { EVM_CHAINS, getEvmPublicClient, getSolanaConnection } from './chains'
import { FEE_RECIPIENT_COSMOS, FEE_RECIPIENT_EVM, FEE_RECIPIENT_SOLANA } from './fees'
import type { AnchorReceipt } from './receipts'
import { fetchWithTimeout, READ_TIMEOUT_MS, RpcHttpError, withTimeout } from './rpc'

export interface ReceiptVerificationCheck {
  id: string
  label: string
  passed: boolean
  detail: string
}

export async function verifyAnchorReceipt(
  receipt: AnchorReceipt,
): Promise<ReceiptVerificationCheck[]> {
  const checks: ReceiptVerificationCheck[] = []

  let publicKeyBytes: Uint8Array
  let sigBytes: Uint8Array
  try {
    publicKeyBytes = base64ToBytes(receipt.publicKey)
    sigBytes = base64ToBytes(receipt.pqSignature)
  } catch {
    return [
      {
        id: 'format',
        label: 'Receipt encoding',
        passed: false,
        detail: 'Invalid base64 public key or signature in receipt.',
      },
    ]
  }

  const sigValid = await verifyMlDsa65Signature(
    sigBytes,
    utf8ToBytes(receipt.message),
    publicKeyBytes,
  )
  checks.push({
    id: 'pq-sig',
    label: 'ML-DSA-65 signature',
    passed: sigValid,
    detail: sigValid
      ? 'Signature verified against the ML-DSA-65 public key.'
      : 'Post-quantum signature verification failed.',
  })

  const recomputed = computeAnchorCommitment({
    publicKey: publicKeyBytes,
    walletAddress: receipt.wallet,
    caip2: receipt.caip2,
  })
  const commitMatches = recomputed.hex.toLowerCase() === receipt.commitment.toLowerCase()
  checks.push({
    id: 'commitment',
    label: 'Commitment hash',
    passed: commitMatches,
    detail: commitMatches
      ? `Matches keccak256 commitment ${recomputed.hex.slice(0, 14)}…`
      : 'Recomputed commitment does not match receipt.',
  })

  if (receipt.cosmosSignature && !receipt.txHash) {
    checks.push({
      id: 'onchain',
      label: 'Off-chain Cosmos signed proof',
      passed: receipt.message.includes(receipt.commitment),
      detail: 'Signed proof (off-chain ADR-36); no on-chain transaction expected.',
    })
    return checks
  }

  if (!receipt.txHash) {
    checks.push({
      id: 'onchain',
      label: 'On-chain transaction',
      passed: false,
      detail: 'No transaction hash present in receipt.',
    })
    return checks
  }

  if (receipt.caip2.startsWith('eip155:')) {
    const chainId = Number.parseInt(receipt.caip2.split(':')[1] ?? '', 10)
    const chainCfg = EVM_CHAINS.find((c) => c.id === chainId)
    const client = Number.isFinite(chainId) ? getEvmPublicClient(chainId) : null

    if (!client || !chainCfg) {
      checks.push({
        id: 'onchain',
        label: 'On-chain transaction',
        passed: false,
        detail: `No EVM RPC configured for ${receipt.caip2}.`,
      })
      return checks
    }

    try {
      const tx = await client.getTransaction({ hash: receipt.txHash as Hash })
      const decoded = hexToString(tx.input)
      const hasCommitment = decoded
        .toLowerCase()
        .includes(receipt.commitment.replace(/^0x/i, '').toLowerCase())
      const recipientOk = tx.to ? getAddress(tx.to) === FEE_RECIPIENT_EVM : false
      checks.push({
        id: 'onchain',
        label: `${chainCfg.name} transaction`,
        passed: hasCommitment && recipientOk,
        detail:
          hasCommitment && recipientOk
            ? 'Transaction input contains commitment and matches expected anchor target.'
            : 'Transaction data or target did not match.',
      })
    } catch {
      checks.push({
        id: 'onchain',
        label: `${chainCfg.name} transaction`,
        passed: false,
        detail: 'Could not fetch transaction from EVM RPC.',
      })
    }
    return checks
  }

  if (receipt.caip2 === 'solana:mainnet') {
    try {
      const conn = getSolanaConnection()
      const tx = await withTimeout(
        conn.getParsedTransaction(receipt.txHash, {
          maxSupportedTransactionVersion: 0,
        }),
        'Solana RPC',
        READ_TIMEOUT_MS,
      )
      if (!tx) {
        checks.push({
          id: 'onchain',
          label: 'Solana transaction',
          passed: false,
          detail: 'Transaction not found on Solana RPC.',
        })
        return checks
      }

      const rawText = JSON.stringify(tx.transaction.message)
      const cleanCommit = receipt.commitment.replace(/^0x/i, '').toLowerCase()
      const hasCommit = rawText.toLowerCase().includes(cleanCommit)
      const hasRecipient = rawText.includes(FEE_RECIPIENT_SOLANA.toBase58())
      checks.push({
        id: 'onchain',
        label: 'Solana transaction',
        passed: hasCommit && hasRecipient,
        detail:
          hasCommit && hasRecipient
            ? 'Memo contains commitment and instruction matches expected anchor target.'
            : 'Memo commitment or target mismatch.',
      })
    } catch {
      checks.push({
        id: 'onchain',
        label: 'Solana transaction',
        passed: false,
        detail: 'Failed to fetch Solana transaction.',
      })
    }
    return checks
  }

  if (receipt.caip2 === 'cosmos:cosmoshub-4' && env.cosmosRest) {
    try {
      const base = env.cosmosRest.replace(/\/$/, '')
      const res = await fetchWithTimeout(`${base}/cosmos/tx/v1beta1/txs/${receipt.txHash}`, {
        label: 'Cosmos REST',
        timeoutMs: READ_TIMEOUT_MS,
      })
      if (!res.ok) {
        throw new RpcHttpError('Cosmos REST', res.status)
      }
      const json = (await res.json()) as {
        tx?: { body?: { memo?: string; messages?: Array<{ to_address?: string }> } }
      }
      const memo = json.tx?.body?.memo ?? ''
      const hasCommit = memo.toLowerCase().includes(receipt.commitment.toLowerCase())
      const recipientOk = FEE_RECIPIENT_COSMOS
        ? Boolean(json.tx?.body?.messages?.some((m) => m.to_address === FEE_RECIPIENT_COSMOS))
        : false
      checks.push({
        id: 'onchain',
        label: 'Cosmos Hub transaction',
        passed: hasCommit && recipientOk,
        detail:
          hasCommit && recipientOk
            ? 'Memo contains commitment and MsgSend matches expected anchor target.'
            : 'Transaction memo or target did not match.',
      })
    } catch {
      checks.push({
        id: 'onchain',
        label: 'Cosmos Hub transaction',
        passed: false,
        detail: 'Could not fetch transaction from Cosmos REST.',
      })
    }
    return checks
  }

  checks.push({
    id: 'onchain',
    label: 'On-chain transaction',
    passed: false,
    detail: `Verification unsupported for ${receipt.caip2}.`,
  })
  return checks
}

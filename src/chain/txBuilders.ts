import {
  ComputeBudgetProgram,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js'
import { concatHex, stringToHex, type Address, type Hex } from 'viem'
import {
  FEE_COSMOS_UATOM,
  FEE_EVM_WEI,
  FEE_RECIPIENT_COSMOS,
  FEE_RECIPIENT_EVM,
  FEE_RECIPIENT_SOLANA,
  FEE_SOL_LAMPORTS,
} from './fees'

export const SOLANA_MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')
export const SOLANA_COMPUTE_UNIT_LIMIT = 40_000
export const MAX_SOLANA_PRIORITY_MICROLAMPORTS = 50_000

export interface EvmAnchorTxParams {
  account: Address
  to: typeof FEE_RECIPIENT_EVM
  value: bigint
  data: Hex
}

export function buildEvmAnchorData(commitmentHex: Hex): Hex {
  return concatHex([stringToHex('ovron:anchor:v1:'), commitmentHex])
}

export function buildEvmAnchorTx(account: Address, commitmentHex: Hex): EvmAnchorTxParams {
  return {
    account,
    to: FEE_RECIPIENT_EVM,
    value: FEE_EVM_WEI,
    data: buildEvmAnchorData(commitmentHex),
  }
}

export interface BuildSolanaAnchorTxInput {
  feePayer: PublicKey
  blockhash: string
  lastValidBlockHeight: number
  priorityMicroLamports: number
  commitmentHex: string
}

export function buildSolanaAnchorTx({
  feePayer,
  blockhash,
  lastValidBlockHeight,
  priorityMicroLamports,
  commitmentHex,
}: BuildSolanaAnchorTxInput): Transaction {
  const clampedPriority = Math.min(
    Math.max(0, Math.round(priorityMicroLamports)),
    MAX_SOLANA_PRIORITY_MICROLAMPORTS,
  )
  const cleanHex = commitmentHex.replace(/^0x/i, '')

  const tx = new Transaction({
    feePayer,
    blockhash,
    lastValidBlockHeight,
  })

  tx.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: SOLANA_COMPUTE_UNIT_LIMIT }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: clampedPriority }),
    SystemProgram.transfer({
      fromPubkey: feePayer,
      toPubkey: FEE_RECIPIENT_SOLANA,
      lamports: Number(FEE_SOL_LAMPORTS),
    }),
    new TransactionInstruction({
      programId: SOLANA_MEMO_PROGRAM_ID,
      keys: [{ pubkey: feePayer, isSigner: true, isWritable: false }],
      data: Buffer.from(`ovron:anchor:v1:${cleanHex}`, 'utf8'),
    }),
  )

  return tx
}

export interface CosmosAnchorTxPayload {
  fromAddress: string
  toAddress: string
  amount: Array<{ denom: 'uatom'; amount: string }>
  memo: string
}

export function buildCosmosAnchorPayload(
  fromAddress: string,
  commitmentHex: string,
): CosmosAnchorTxPayload {
  if (!FEE_RECIPIENT_COSMOS) {
    throw new Error('Cosmos fee recipient is not configured')
  }
  return {
    fromAddress,
    toAddress: FEE_RECIPIENT_COSMOS,
    amount: [{ denom: 'uatom', amount: FEE_COSMOS_UATOM.toString() }],
    memo: `ovron:anchor:v1:${commitmentHex}`,
  }
}

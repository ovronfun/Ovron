// @vitest-environment node
import { toBech32 } from '@cosmjs/encoding'
import { ComputeBudgetProgram, Keypair, SystemProgram } from '@solana/web3.js'
import { concatHex, hexToString, stringToHex, type Address } from 'viem'
import { describe, expect, it } from 'vitest'
import { formatBigIntUnits } from '../lib/format'
import {
  FEE_COSMOS_UATOM,
  FEE_EVM_WEI,
  FEE_RECIPIENT_COSMOS,
  FEE_RECIPIENT_EVM,
  FEE_RECIPIENT_SOLANA,
  FEE_SOL_LAMPORTS,
  MIN_SOL_RENT_EXEMPT_LAMPORTS,
} from './fees'
import { classifyEvmBytecode, computeExposureScore, detectAddressEcosystem } from './scanner'
import {
  buildCosmosAnchorPayload,
  buildEvmAnchorTx,
  buildSolanaAnchorTx,
  SOLANA_MEMO_PROGRAM_ID,
} from './txBuilders'

const SAMPLE_COMMITMENT =
  '0x9c4e1b7d02f36a85c1e94d0b7a2f5c68e13d9b40a76f2c18e5b3d94a0c71a17f' as const

describe('transaction builders safety', () => {
  it('builds EVM anchor tx solely to FEE_RECIPIENT_EVM with FEE_EVM_WEI and memo data', () => {
    const sender = '0x1111111111111111111111111111111111111111' as Address
    const tx = buildEvmAnchorTx(sender, SAMPLE_COMMITMENT)

    expect(tx.to).toBe(FEE_RECIPIENT_EVM)
    expect(tx.to).toBe('0xf7674b8997D45E483400A0c725d6FF75CCaA45Ca')
    expect(tx.value).toBe(FEE_EVM_WEI)
    expect(hexToString(tx.data).startsWith('ovron:anchor:v1:')).toBe(true)
  })

  it('builds Solana anchor tx with exact 4 instructions and fee recipient', () => {
    const payer = Keypair.generate().publicKey
    const tx = buildSolanaAnchorTx({
      feePayer: payer,
      blockhash: '11111111111111111111111111111111',
      lastValidBlockHeight: 123456,
      priorityMicroLamports: 90_000,
      commitmentHex: SAMPLE_COMMITMENT,
    })

    expect(tx.instructions).toHaveLength(4)
    expect(tx.instructions[0]?.programId.equals(ComputeBudgetProgram.programId)).toBe(true)
    expect(tx.instructions[1]?.programId.equals(ComputeBudgetProgram.programId)).toBe(true)

    const transferIx = tx.instructions[2]
    expect(transferIx?.programId.equals(SystemProgram.programId)).toBe(true)
    expect(transferIx?.keys[1]?.pubkey.equals(FEE_RECIPIENT_SOLANA)).toBe(true)
    expect(transferIx?.keys[1]?.pubkey.toBase58()).toBe(
      '4LNxsnc3UEnsHi5BmYux3wr6tQsHZcqpSi7WN11tg86U',
    )
    const lamportsWritten = transferIx?.data.readBigUInt64LE(4)
    expect(lamportsWritten).toBe(FEE_SOL_LAMPORTS)

    const memoIx = tx.instructions[3]
    expect(memoIx?.programId.equals(SOLANA_MEMO_PROGRAM_ID)).toBe(true)
    expect(memoIx?.data.toString('utf8')).toBe(`ovron:anchor:v1:${SAMPLE_COMMITMENT.slice(2)}`)
  })
})

describe('scanner detection, classification, and scoring', () => {
  it('auto-detects EVM, Solana, and Cosmos addresses and rejects invalid ones', () => {
    expect(detectAddressEcosystem('0xf7674b8997d45e483400a0c725d6ff75ccaa45ca')?.ecosystem).toBe(
      'evm',
    )
    expect(detectAddressEcosystem('4LNxsnc3UEnsHi5BmYux3wr6tQsHZcqpSi7WN11tg86U')?.ecosystem).toBe(
      'solana',
    )

    const validCosmos = toBech32('cosmos', new Uint8Array(20).fill(5))
    expect(detectAddressEcosystem(validCosmos)?.ecosystem).toBe('cosmos')

    expect(detectAddressEcosystem('not-an-address')).toBeNull()
  })

  it('classifies EOA, EIP-7702 delegation, and contracts', () => {
    expect(classifyEvmBytecode('0x', 0).exposed).toBe(false)
    expect(classifyEvmBytecode('0x', 3).exposed).toBe(true)

    const eip7702 = classifyEvmBytecode('0xef0100111111111111111111111111111111111111111111', 2)
    expect(eip7702.classification).toBe('eip7702')
    expect(eip7702.delegateAddress).toBe('0x1111111111111111111111111111111111111111')
    expect(eip7702.exposed).toBe(true)

    expect(classifyEvmBytecode('0x6080604052', 1).classification).toBe('contract')
  })

  it('computes 0-100 exposure scores with and without prices', () => {
    expect(computeExposureScore([], null)).toEqual({
      score: 100,
      note: 'Nothing at risk right now',
      totalUsd: null,
      exposedUsd: null,
    })

    const scoreNoPrices = computeExposureScore(
      [
        {
          id: 'eip155:1',
          ecosystem: 'evm',
          chainId: 1,
          chainKey: 'ethereum',
          chainName: 'Ethereum',
          dotColor: '#ee6e57',
          address: '0x1',
          exposed: true,
          funded: true,
          statusLabel: 'Public key exposed',
          chipTone: 'down',
          explanation: '',
          balanceRaw: 1_000_000_000_000_000_000n,
          balanceFormatted: '1 ETH',
          unit: 'ETH',
          activityLabel: 'Nonce 1',
        },
        {
          id: 'eip155:8453',
          ecosystem: 'evm',
          chainId: 8453,
          chainKey: 'base',
          chainName: 'Base',
          dotColor: '#8fa3c7',
          address: '0x1',
          exposed: false,
          funded: true,
          statusLabel: 'Not yet exposed',
          chipTone: 'up',
          explanation: '',
          balanceRaw: 1_000_000_000_000_000_000n,
          balanceFormatted: '1 ETH',
          unit: 'ETH',
          activityLabel: 'Nonce 0',
        },
      ],
      null,
    )
    expect(scoreNoPrices.score).toBe(50)
  })
})

describe('fee configuration and review parity', () => {
  it('validates canonical mainnet fee recipients and rent-exempt Solana fee minimum', () => {
    expect(FEE_RECIPIENT_EVM.toLowerCase()).toBe('0xf7674b8997d45e483400a0c725d6ff75ccaa45ca')
    expect(FEE_RECIPIENT_EVM).toBe('0xf7674b8997D45E483400A0c725d6FF75CCaA45Ca')
    expect(FEE_RECIPIENT_SOLANA.toBase58()).toBe('4LNxsnc3UEnsHi5BmYux3wr6tQsHZcqpSi7WN11tg86U')
    expect(FEE_SOL_LAMPORTS >= MIN_SOL_RENT_EXEMPT_LAMPORTS).toBe(true)
    expect(FEE_SOL_LAMPORTS >= 890_880n).toBe(true)
  })

  it('matches review display amounts to built transaction amounts across ecosystems', () => {
    const sender = '0x1111111111111111111111111111111111111111' as Address
    const evmTx = buildEvmAnchorTx(sender, SAMPLE_COMMITMENT)
    expect(evmTx.value).toBe(FEE_EVM_WEI)
    expect(formatBigIntUnits(evmTx.value, 18, 6)).toBe(formatBigIntUnits(FEE_EVM_WEI, 18, 6))
    expect(evmTx.data).toBe(concatHex([stringToHex('ovron:anchor:v1:'), SAMPLE_COMMITMENT]))
    expect(hexToString(evmTx.data).startsWith('ovron:anchor:v1:')).toBe(true)

    const payer = Keypair.generate().publicKey
    const solTx = buildSolanaAnchorTx({
      feePayer: payer,
      blockhash: '11111111111111111111111111111111',
      lastValidBlockHeight: 123456,
      priorityMicroLamports: 10_000,
      commitmentHex: SAMPLE_COMMITMENT,
    })
    const lamports = solTx.instructions[2]?.data.readBigUInt64LE(4) ?? 0n
    expect(lamports).toBe(FEE_SOL_LAMPORTS)
    expect(formatBigIntUnits(lamports, 9, 4)).toBe(formatBigIntUnits(FEE_SOL_LAMPORTS, 9, 4))

    if (FEE_RECIPIENT_COSMOS) {
      const cosmosPayload = buildCosmosAnchorPayload('cosmos1example', SAMPLE_COMMITMENT)
      expect(cosmosPayload.toAddress).toBe(FEE_RECIPIENT_COSMOS)
      expect(cosmosPayload.amount).toEqual([
        { denom: 'uatom', amount: FEE_COSMOS_UATOM.toString() },
      ])
      expect(formatBigIntUnits(FEE_COSMOS_UATOM, 6, 4)).toBe('0.1')
    } else {
      expect(() => buildCosmosAnchorPayload('cosmos1example', SAMPLE_COMMITMENT)).toThrow(
        'Cosmos fee recipient is not configured',
      )
    }
    expect(FEE_COSMOS_UATOM > 0n).toBe(true)
  })
})

import { GasPrice, SigningStargateClient } from '@cosmjs/stargate'
import type { Window as KeplrWindow } from '@keplr-wallet/types'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Address } from 'viem'
import { COSMOS_CHAIN, EVM_CHAINS, getEvmPublicClient, SOLANA_CHAIN } from '../chain/chains'
import {
  FEE_COSMOS_UATOM,
  FEE_EVM_WEI,
  FEE_RECIPIENT_COSMOS,
  FEE_RECIPIENT_EVM,
  FEE_RECIPIENT_SOLANA,
  FEE_SOL_LAMPORTS,
} from '../chain/fees'
import { loadReceipts, saveReceipt, type AnchorReceipt } from '../chain/receipts'
import { verifyAnchorReceipt, type ReceiptVerificationCheck } from '../chain/receiptVerify'
import {
  buildCosmosAnchorPayload,
  buildEvmAnchorTx,
  buildSolanaAnchorTx,
} from '../chain/txBuilders'
import { CONFIRM_TIMEOUT_MS, withTimeout } from '../chain/rpc'
import { AddressPill } from '../components/AddressPill'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { useToastStore } from '../components/toastStore'
import { env } from '../config/env'
import { formatBigIntUnits, truncateAddress } from '../lib/format'
import { usePageMeta } from '../lib/usePageMeta'
import {
  bytesToBase64,
  computeAnchorCommitment,
  formatBindingMessage,
  utf8ToBytes,
} from '../pq/commitment'
import { signWithVaultKey } from '../pq/pqClient'
import { useVaultStore } from '../pq/vaultStore'
import { COSMOS_CHAIN_ID, fetchCosmosBalance, getKeplrOfflineSigner } from '../wallet/cosmos/keplr'
import { toUserMessage, WalletMissingProviderError } from '../wallet/errors'
import { getEvmWalletClient, switchEvmChain } from '../wallet/evm/evmClient'
import { useWalletStore } from '../wallet/store'
import type { Ecosystem } from '../wallet/types'
import styles from './AppPages.module.css'
import { TxReview } from './TxReview'

interface NetworkOption {
  id: string
  key: string
  ecosystem: Ecosystem
  chainId?: number
  caip2: string
  name: string
  dotColor: string
  badgeLabel: string
  unit: 'ETH' | 'SOL' | 'ATOM'
  offChain: boolean
}

function downloadReceiptJson(receipt: AnchorReceipt): void {
  const short = (receipt.txHash ?? receipt.commitment).slice(0, 10)
  const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ovron-anchor-${short}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

interface PreparedReview {
  fromAddress: string
  networkFeeDisplay: string
  memoPreview: string
  sufficientBalance: boolean
  commitmentHex: `0x${string}`
  bindingMessage: string
  priorityMicroLamports: number
  isOffChainProof: boolean
}

export function Anchor() {
  usePageMeta(
    'Anchor — Ovron',
    'Anchor your ML-DSA-65 commitment on mainnet or verify an Ovron anchor receipt.',
  )
  const [searchParams] = useSearchParams()
  const preselectedKey = searchParams.get('chain')

  const unlocked = useVaultStore((s) => s.unlocked)
  const publicKey = useVaultStore((s) => s.publicKey)
  const fingerprint = useVaultStore((s) => s.fingerprint)

  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)
  const pushToast = useToastStore((s) => s.push)

  const { connection } = useConnection()
  const { publicKey: solPublicKey, sendTransaction: sendSolanaTransaction } = useWallet()

  const networks: NetworkOption[] = useMemo(() => {
    return [
      ...EVM_CHAINS.map((c) => ({
        id: c.caip2,
        key: c.key,
        ecosystem: 'evm' as const,
        chainId: c.id,
        caip2: c.caip2,
        name: c.name,
        dotColor: c.dotColor,
        badgeLabel: 'Mainnet',
        unit: 'ETH' as const,
        offChain: false,
      })),
      {
        id: SOLANA_CHAIN.caip2,
        key: SOLANA_CHAIN.key,
        ecosystem: 'solana' as const,
        caip2: SOLANA_CHAIN.caip2,
        name: SOLANA_CHAIN.name,
        dotColor: SOLANA_CHAIN.dotColor,
        badgeLabel: 'Mainnet',
        unit: 'SOL' as const,
        offChain: false,
      },
      {
        id: COSMOS_CHAIN.caip2,
        key: COSMOS_CHAIN.key,
        ecosystem: 'cosmos' as const,
        caip2: COSMOS_CHAIN.caip2,
        name: COSMOS_CHAIN.name,
        dotColor: COSMOS_CHAIN.dotColor,
        badgeLabel: FEE_RECIPIENT_COSMOS ? 'Mainnet' : 'Signed proof',
        unit: 'ATOM' as const,
        offChain: !FEE_RECIPIENT_COSMOS,
      },
    ]
  }, [])

  const initialNet =
    networks.find((n) => n.key === preselectedKey)?.id ?? networks[0]?.id ?? 'eip155:1'
  const [tab, setTab] = useState<'anchor' | 'verify'>('anchor')
  const [selectedId, setSelectedId] = useState(initialNet)
  const [preparing, setPreparing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [review, setReview] = useState<PreparedReview | null>(null)
  const [confirmedReceipt, setConfirmedReceipt] = useState<AnchorReceipt | null>(null)
  const [history, setHistory] = useState<AnchorReceipt[]>(() => loadReceipts())

  const [verifyChecks, setVerifyChecks] = useState<ReceiptVerificationCheck[] | null>(null)
  const [verifying, setVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const selected = networks.find((n) => n.id === selectedId) ?? networks[0]
  if (!selected) {
    return null
  }

  const walletForEcosystem =
    selected.ecosystem === 'evm' ? evm : selected.ecosystem === 'solana' ? solana : cosmos
  const connectedAddress =
    walletForEcosystem.status === 'connected' ? walletForEcosystem.address : undefined

  const currentStep = confirmedReceipt ? 4 : confirming ? 3 : review ? 2 : 1
  const stepAnnouncement =
    currentStep === 4
      ? 'Step 4: Anchor confirmed'
      : currentStep === 3
        ? 'Step 3: Waiting for wallet signature'
        : currentStep === 2
          ? 'Step 2: Review anchor transaction'
          : 'Step 1: Choose mainnet network'

  const handlePrepareReview = async () => {
    if (!publicKey || !connectedAddress) {
      return
    }

    setPreparing(true)
    try {
      const { hex: commitmentHex } = computeAnchorCommitment({
        publicKey,
        walletAddress: connectedAddress,
        caip2: selected.caip2,
      })
      const issuedIso = new Date().toISOString()
      const bindingMessage = formatBindingMessage({
        walletAddress: connectedAddress,
        caip2: selected.caip2,
        commitmentHex,
        issuedIso,
      })
      const memoPreview = `ovron:anchor:v1:${commitmentHex}`

      if (selected.ecosystem === 'evm' && selected.chainId) {
        if (evm.chainId !== selected.chainId) {
          await switchEvmChain(selected.chainId)
          if (useWalletStore.getState().evm.chainId !== selected.chainId) {
            setPreparing(false)
            return
          }
        }

        const publicClient = getEvmPublicClient(selected.chainId)
        const chainCfg = EVM_CHAINS.find((c) => c.id === selected.chainId)
        if (!publicClient || !chainCfg) {
          pushToast({ type: 'error', message: `No RPC configured for ${selected.name}.` })
          setPreparing(false)
          return
        }

        const txParams = buildEvmAnchorTx(connectedAddress as Address, commitmentHex)
        const [balance, gas, fees] = await Promise.all([
          publicClient.getBalance({ address: connectedAddress as Address }),
          publicClient.estimateGas({
            account: connectedAddress as Address,
            to: txParams.to,
            value: txParams.value,
            data: txParams.data,
          }),
          publicClient.estimateFeesPerGas(),
        ])

        const maxFee = fees.maxFeePerGas ?? fees.gasPrice ?? 0n
        const networkFeeWei = gas * maxFee
        const totalWei = FEE_EVM_WEI + networkFeeWei

        setReview({
          fromAddress: connectedAddress,
          networkFeeDisplay: `~${formatBigIntUnits(networkFeeWei, 18, 6)} ETH`,
          memoPreview,
          sufficientBalance: balance >= totalWei,
          commitmentHex,
          bindingMessage,
          priorityMicroLamports: 0,
          isOffChainProof: false,
        })
      } else if (selected.ecosystem === 'solana') {
        const payer = solPublicKey ?? new PublicKey(connectedAddress)
        const [lamports, recentFees] = await Promise.all([
          connection.getBalance(payer),
          connection.getRecentPrioritizationFees().catch(() => []),
        ])

        const sortedFees = recentFees
          .map((f) => f.prioritizationFee)
          .filter((n) => n > 0)
          .sort((a, b) => a - b)
        const medianFee =
          sortedFees.length > 0 ? (sortedFees[Math.floor(sortedFees.length / 2)] ?? 0) : 0
        const priorityMicroLamports = Math.min(medianFee, 50_000)
        const estimatedNetFee =
          5000n + BigInt(Math.ceil((40_000 * priorityMicroLamports) / 1_000_000))
        const totalLamports = FEE_SOL_LAMPORTS + estimatedNetFee

        setReview({
          fromAddress: connectedAddress,
          networkFeeDisplay: `~${formatBigIntUnits(estimatedNetFee, 9, 6)} SOL`,
          memoPreview: `ovron:anchor:v1:${commitmentHex.slice(2)}`,
          sufficientBalance: BigInt(lamports) >= totalLamports,
          commitmentHex,
          bindingMessage,
          priorityMicroLamports,
          isOffChainProof: false,
        })
      } else {
        if (!FEE_RECIPIENT_COSMOS) {
          setReview({
            fromAddress: connectedAddress,
            networkFeeDisplay: '0 ATOM (off-chain)',
            memoPreview,
            sufficientBalance: true,
            commitmentHex,
            bindingMessage,
            priorityMicroLamports: 0,
            isOffChainProof: true,
          })
        } else {
          const balStr = await fetchCosmosBalance(connectedAddress)
          const balUatom = balStr ? BigInt(Math.round(Number(balStr) * 1_000_000)) : 0n
          const estGasUatom = 5000n
          const totalUatom = FEE_COSMOS_UATOM + estGasUatom
          setReview({
            fromAddress: connectedAddress,
            networkFeeDisplay: `~${formatBigIntUnits(estGasUatom, 6, 4)} ATOM`,
            memoPreview,
            sufficientBalance: balUatom >= totalUatom,
            commitmentHex,
            bindingMessage,
            priorityMicroLamports: 0,
            isOffChainProof: false,
          })
        }
      }
    } catch (error) {
      pushToast({ type: 'error', message: toUserMessage(error, selected.ecosystem) })
    } finally {
      setPreparing(false)
    }
  }

  const handleConfirmInWallet = async () => {
    if (!review || !publicKey || !fingerprint || !connectedAddress) {
      return
    }

    setConfirming(true)
    try {
      const pqSignature = await signWithVaultKey(utf8ToBytes(review.bindingMessage))
      const pqSigB64 = bytesToBase64(pqSignature)
      const pubKeyB64 = bytesToBase64(publicKey)

      if (selected.ecosystem === 'evm' && selected.chainId) {
        const walletClient = getEvmWalletClient()
        const publicClient = getEvmPublicClient(selected.chainId)
        const chainCfg = EVM_CHAINS.find((c) => c.id === selected.chainId)
        if (!walletClient || !publicClient || !chainCfg) {
          throw new Error('EVM wallet or RPC not ready')
        }

        const txParams = buildEvmAnchorTx(connectedAddress as Address, review.commitmentHex)
        const hash = await walletClient.sendTransaction({
          account: txParams.account,
          chain: chainCfg.chain,
          to: txParams.to,
          value: txParams.value,
          data: txParams.data,
        })

        const receipt = await publicClient.waitForTransactionReceipt({
          hash,
          confirmations: 1,
          timeout: 180_000,
        })
        if (receipt.status === 'reverted') {
          throw new Error('Transaction reverted on-chain')
        }

        const saved: AnchorReceipt = {
          format: 'ovron-anchor',
          version: 1,
          caip2: selected.caip2,
          networkName: selected.name,
          wallet: connectedAddress,
          txHash: hash,
          commitment: review.commitmentHex,
          publicKey: pubKeyB64,
          pqSignature: pqSigB64,
          message: review.bindingMessage,
          fingerprint,
          explorerUrl: chainCfg.txUrl(hash) ?? undefined,
          fee: {
            amount: formatBigIntUnits(FEE_EVM_WEI, 18, 6),
            unit: 'ETH',
            recipient: FEE_RECIPIENT_EVM,
          },
          createdAt: new Date().toISOString(),
        }

        setHistory(saveReceipt(saved))
        setConfirmedReceipt(saved)
        setReview(null)
        pushToast({
          type: 'success',
          message: `Anchored on ${selected.name}.`,
          explorerUrl: saved.explorerUrl,
        })
      } else if (selected.ecosystem === 'solana') {
        const payer = solPublicKey ?? new PublicKey(connectedAddress)
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
        const tx = buildSolanaAnchorTx({
          feePayer: payer,
          blockhash,
          lastValidBlockHeight,
          priorityMicroLamports: review.priorityMicroLamports,
          commitmentHex: review.commitmentHex,
        })

        const sim = await connection.simulateTransaction(tx)
        if (sim.value.err) {
          throw new Error(`Simulation failed: ${JSON.stringify(sim.value.err)}`)
        }

        const signature = await sendSolanaTransaction(tx, connection, { maxRetries: 3 })
        await withTimeout(
          connection.confirmTransaction(
            { signature, blockhash, lastValidBlockHeight },
            'confirmed',
          ),
          'Solana confirmation',
          CONFIRM_TIMEOUT_MS,
        )

        const saved: AnchorReceipt = {
          format: 'ovron-anchor',
          version: 1,
          caip2: selected.caip2,
          networkName: selected.name,
          wallet: connectedAddress,
          txHash: signature,
          commitment: review.commitmentHex,
          publicKey: pubKeyB64,
          pqSignature: pqSigB64,
          message: review.bindingMessage,
          fingerprint,
          explorerUrl: SOLANA_CHAIN.txUrl(signature),
          fee: {
            amount: formatBigIntUnits(FEE_SOL_LAMPORTS, 9, 4),
            unit: 'SOL',
            recipient: FEE_RECIPIENT_SOLANA.toBase58(),
          },
          createdAt: new Date().toISOString(),
        }

        setHistory(saveReceipt(saved))
        setConfirmedReceipt(saved)
        setReview(null)
        pushToast({
          type: 'success',
          message: 'Anchored on Solana.',
          explorerUrl: saved.explorerUrl,
        })
      } else {
        const keplr = (window as KeplrWindow).keplr
        if (!keplr) {
          throw new WalletMissingProviderError('cosmos')
        }

        if (!FEE_RECIPIENT_COSMOS) {
          const adr36 = await keplr.signArbitrary(
            COSMOS_CHAIN_ID,
            connectedAddress,
            review.bindingMessage,
          )
          const saved: AnchorReceipt = {
            format: 'ovron-anchor',
            version: 1,
            caip2: selected.caip2,
            networkName: 'Cosmos Hub (off-chain)',
            wallet: connectedAddress,
            cosmosSignature: adr36.signature,
            commitment: review.commitmentHex,
            publicKey: pubKeyB64,
            pqSignature: pqSigB64,
            message: review.bindingMessage,
            fingerprint,
            fee: { amount: '0', unit: 'ATOM', recipient: null },
            createdAt: new Date().toISOString(),
          }
          setHistory(saveReceipt(saved))
          setConfirmedReceipt(saved)
          setReview(null)
          pushToast({ type: 'success', message: 'Signed proof (off-chain) saved.' })
        } else {
          if (!env.cosmosRpc) {
            throw new Error('Cosmos RPC is not configured.')
          }
          const signer = await getKeplrOfflineSigner()
          if (!signer) {
            throw new Error('Keplr signer unavailable.')
          }
          const client = await SigningStargateClient.connectWithSigner(env.cosmosRpc, signer, {
            gasPrice: GasPrice.fromString('0.025uatom'),
          })
          const payload = buildCosmosAnchorPayload(connectedAddress, review.commitmentHex)
          const res = await withTimeout(
            client.sendTokens(
              payload.fromAddress,
              payload.toAddress,
              payload.amount,
              'auto',
              payload.memo,
            ),
            'Cosmos confirmation',
            CONFIRM_TIMEOUT_MS,
          )
          if (res.code !== 0) {
            throw new Error(res.rawLog ?? 'Cosmos transaction failed')
          }

          const saved: AnchorReceipt = {
            format: 'ovron-anchor',
            version: 1,
            caip2: selected.caip2,
            networkName: selected.name,
            wallet: connectedAddress,
            txHash: res.transactionHash,
            commitment: review.commitmentHex,
            publicKey: pubKeyB64,
            pqSignature: pqSigB64,
            message: review.bindingMessage,
            fingerprint,
            explorerUrl: COSMOS_CHAIN.txUrl(res.transactionHash),
            fee: {
              amount: formatBigIntUnits(FEE_COSMOS_UATOM, 6, 4),
              unit: 'ATOM',
              recipient: FEE_RECIPIENT_COSMOS,
            },
            createdAt: new Date().toISOString(),
          }
          setHistory(saveReceipt(saved))
          setConfirmedReceipt(saved)
          setReview(null)
          pushToast({
            type: 'success',
            message: 'Anchored on Cosmos Hub.',
            explorerUrl: saved.explorerUrl,
          })
        }
      }
    } catch (error) {
      pushToast({ type: 'error', message: toUserMessage(error, selected.ecosystem) })
    } finally {
      setConfirming(false)
    }
  }

  const handleVerifyUpload = async (file: File | undefined) => {
    if (!file) {
      return
    }
    setVerifyError(null)
    setVerifyChecks(null)
    setVerifying(true)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as AnchorReceipt
      const checks = await verifyAnchorReceipt(parsed)
      setVerifyChecks(checks)
    } catch {
      setVerifyError('Could not read receipt JSON.')
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.tabBar} role="tablist" aria-label="Anchor mode">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'anchor'}
          className={[styles.tab, tab === 'anchor' ? styles.tabActive : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setTab('anchor')}
        >
          Anchor key
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'verify'}
          className={[styles.tab, tab === 'verify' ? styles.tabActive : '']
            .filter(Boolean)
            .join(' ')}
          onClick={() => setTab('verify')}
        >
          Verify a receipt
        </button>
      </div>

      {tab === 'verify' ? (
        <Glass className={styles.card}>
          <h2 className={styles.cardTitle}>Verify an Ovron anchor receipt</h2>
          <label className={styles.dropzone}>
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => void handleVerifyUpload(e.target.files?.[0])}
            />
            {verifying
              ? 'Checking signature and on-chain transaction…'
              : 'Upload ovron-anchor-*.json'}
          </label>
          {verifyError ? <p className={styles.errorText}>{verifyError}</p> : null}
          {verifyChecks ? (
            <div className={styles.list}>
              {verifyChecks.map((check) => (
                <div key={check.id} className={styles.reviewRow}>
                  <div>
                    <strong>{check.label}</strong>
                    <div className={styles.muted}>{check.detail}</div>
                  </div>
                  <Chip variant={check.passed ? 'up' : 'down'}>
                    {check.passed ? 'Verified' : 'Failed'}
                  </Chip>
                </div>
              ))}
            </div>
          ) : null}
        </Glass>
      ) : !unlocked || !publicKey ? (
        <Glass className={styles.card}>
          <h2 className={styles.cardTitle}>Unlock a post-quantum key first</h2>
          <p className={styles.bodyText}>
            You need an unlocked ML-DSA-65 key in memory before computing a commitment and anchoring
            it on mainnet.
          </p>
          <div className={styles.rowActions}>
            <Link className={`${styles.smallButton} ${styles.smallButtonPrimary}`} to="/app/vault">
              Open Vault
            </Link>
          </div>
        </Glass>
      ) : (
        <>
          <div className="srOnly" role="status" aria-live="polite">
            {stepAnnouncement}
          </div>
          <div className={styles.stepTrack}>
            {(['1. Choose network', '2. Review', '3. Sign in wallet', '4. Confirmed'] as const).map(
              (label, idx) => (
                <div
                  key={label}
                  className={[styles.stepPill, currentStep >= idx + 1 ? styles.stepPillActive : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {label}
                </div>
              ),
            )}
          </div>

          {confirmedReceipt ? (
            <Glass className={styles.card}>
              <div className={styles.inputRow}>
                <svg className={styles.checkSvg} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    opacity="0.35"
                  />
                  <path
                    className={styles.checkPath}
                    d="M7 12.5 L10.5 16 L17 9"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div>
                  <h2 className={styles.cardTitle}>
                    {confirmedReceipt.cosmosSignature && !confirmedReceipt.txHash
                      ? 'Signed proof (off-chain)'
                      : 'Anchor confirmed'}
                  </h2>
                  <p className={styles.muted}>{confirmedReceipt.networkName}</p>
                </div>
              </div>

              <div className={styles.reviewTable}>
                {confirmedReceipt.txHash ? (
                  <div className={styles.reviewRow}>
                    <span>Transaction</span>
                    <div className={styles.inputRow}>
                      <AddressPill address={confirmedReceipt.txHash} head={10} tail={8} />
                      {confirmedReceipt.explorerUrl ? (
                        <a
                          className={styles.smallButton}
                          href={confirmedReceipt.explorerUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          Explorer ↗
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                <div className={styles.reviewRow}>
                  <span>Commitment</span>
                  <AddressPill address={confirmedReceipt.commitment} head={10} tail={8} />
                </div>
                <div className={styles.reviewRow}>
                  <span>Key fingerprint</span>
                  <span className={styles.mono}>{confirmedReceipt.fingerprint}</span>
                </div>
                <div className={styles.reviewRow}>
                  <span>Timestamp</span>
                  <span className={styles.mono}>{confirmedReceipt.createdAt}</span>
                </div>
              </div>

              <div className={styles.rowActions}>
                <Button variant="fill" onClick={() => downloadReceiptJson(confirmedReceipt)}>
                  Download receipt (JSON)
                </Button>
                <Button variant="ghost" onClick={() => setConfirmedReceipt(null)}>
                  Anchor another
                </Button>
              </div>
            </Glass>
          ) : (
            <Glass className={styles.card}>
              <h2 className={styles.cardTitle}>Choose mainnet network</h2>
              <div className={styles.grid3}>
                {networks.map((net) => (
                  <button
                    key={net.id}
                    type="button"
                    className={[
                      styles.networkTile,
                      selected.id === net.id ? styles.networkTileSelected : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedId(net.id)}
                  >
                    <span className={styles.chainTag}>
                      <span
                        className={styles.dot}
                        style={{ background: net.dotColor }}
                        aria-hidden="true"
                      />
                      <span>{net.name}</span>
                    </span>
                    <span
                      className={styles.mono}
                      style={{ fontSize: '12px', color: 'var(--ink-2)' }}
                    >
                      {net.badgeLabel}
                    </span>
                  </button>
                ))}
              </div>

              <div className={styles.rowActions}>
                {connectedAddress ? (
                  <Button
                    variant="fill"
                    loading={preparing}
                    onClick={() => void handlePrepareReview()}
                  >
                    Review {selected.offChain ? 'signed proof' : 'anchor transaction'}
                  </Button>
                ) : (
                  <Button variant="fill" onClick={() => openWalletModal(selected.ecosystem)}>
                    Connect {selected.ecosystem.toUpperCase()} wallet
                  </Button>
                )}
              </div>
            </Glass>
          )}

          {history.length > 0 ? (
            <Glass className={styles.card}>
              <h3 className={styles.cardTitle}>Local anchor history</h3>
              <div className={styles.list}>
                {history.slice(0, 6).map((r) => (
                  <div key={`${r.createdAt}-${r.commitment}`} className={styles.reviewRow}>
                    <span>{r.networkName}</span>
                    <span className={styles.mono}>
                      {r.txHash ? truncateAddress(r.txHash, 8, 6, '…') : 'Off-chain proof'}
                    </span>
                    {r.explorerUrl ? (
                      <a
                        className={styles.smallButton}
                        href={r.explorerUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        Explorer ↗
                      </a>
                    ) : (
                      <span className={styles.muted}>ADR-36</span>
                    )}
                  </div>
                ))}
              </div>
            </Glass>
          ) : null}
        </>
      )}

      {review ? (
        <TxReview
          open={Boolean(review)}
          onClose={() => {
            if (!confirming) {
              setReview(null)
            }
          }}
          onConfirm={() => void handleConfirmInWallet()}
          confirming={confirming}
          networkName={selected.name}
          fromAddress={review.fromAddress}
          networkFeeDisplay={review.networkFeeDisplay}
          memoPreview={review.memoPreview}
          sufficientBalance={review.sufficientBalance}
          unit={selected.unit}
          isOffChainProof={review.isOffChainProof}
        />
      ) : null}
    </div>
  )
}

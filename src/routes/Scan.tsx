import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EVM_CHAINS } from '../chain/chains'
import { usePageMeta } from '../lib/usePageMeta'
import {
  computeExposureScore,
  detectAddressEcosystem,
  fetchUsdPrices,
  scanCosmosAddress,
  scanEvmChain,
  scanSolanaAddress,
  type ChainScanResult,
  type UsdPrices,
} from '../chain/scanner'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { useWalletStore } from '../wallet/store'
import styles from './AppPages.module.css'

function formatUsd(
  raw: bigint,
  unit: 'ETH' | 'SOL' | 'ATOM',
  prices: UsdPrices | null,
): string | null {
  if (!prices) {
    return null
  }
  const decimals = unit === 'ETH' ? 18 : unit === 'SOL' ? 9 : 6
  const usd = (Number(raw) / 10 ** decimals) * prices[unit]
  if (!Number.isFinite(usd)) {
    return null
  }
  return usd < 0.01 && usd > 0
    ? '< $0.01'
    : usd.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}

export function Scan() {
  usePageMeta(
    'Scanner — Ovron',
    'Scan any EVM, Solana, or Cosmos address for classical public-key exposure.',
  )
  const gaugeGradId = useId().replace(/:/g, '')
  const [searchParams] = useSearchParams()
  const preselectedChain = searchParams.get('chain')
  const initialAddr = searchParams.get('address') ?? ''

  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)

  const [input, setInput] = useState(initialAddr)
  const [chainFilter, setChainFilter] = useState<string>(preselectedChain ?? 'all')
  const [inputError, setInputError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [results, setResults] = useState<ChainScanResult[]>([])
  const [prices, setPrices] = useState<UsdPrices | null>(null)
  const [lastScannedTarget, setLastScannedTarget] = useState<string | null>(null)

  const runScanForAddresses = useCallback(
    async (addresses: Array<{ ecosystem: 'evm' | 'solana' | 'cosmos'; normalized: string }>) => {
      setInputError(null)
      setScanning(true)
      setResults([])

      const pricePromise = fetchUsdPrices()
      const tasks: Array<Promise<ChainScanResult>> = []

      for (const item of addresses) {
        if (item.ecosystem === 'evm') {
          const targetChains =
            chainFilter !== 'all' && EVM_CHAINS.some((c) => c.key === chainFilter)
              ? EVM_CHAINS.filter((c) => c.key === chainFilter)
              : EVM_CHAINS
          for (const chain of targetChains) {
            tasks.push(scanEvmChain(chain.id, item.normalized))
          }
        } else if (item.ecosystem === 'solana') {
          tasks.push(scanSolanaAddress(item.normalized))
        } else if (item.ecosystem === 'cosmos') {
          tasks.push(scanCosmosAddress(item.normalized))
        }
      }

      const [settled, fetchedPrices] = await Promise.all([Promise.allSettled(tasks), pricePromise])

      const rows: ChainScanResult[] = settled
        .filter((r): r is PromiseFulfilledResult<ChainScanResult> => r.status === 'fulfilled')
        .map((r) => r.value)

      setResults(rows)
      setPrices(fetchedPrices)
      setLastScannedTarget(addresses.map((a) => a.normalized).join(', '))
      setScanning(false)
    },
    [chainFilter],
  )

  useEffect(() => {
    if (!initialAddr) {
      return
    }
    const detected = detectAddressEcosystem(initialAddr)
    if (!detected) {
      return
    }
    let active = true
    void Promise.resolve().then(async () => {
      if (!active) return
      await runScanForAddresses([detected])
    })
    return () => {
      active = false
    }
  }, [initialAddr, runScanForAddresses])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const detected = detectAddressEcosystem(input)
    if (!detected) {
      setInputError("That doesn't look like an EVM, Solana or Cosmos address.")
      return
    }
    void runScanForAddresses([detected])
  }

  const handleScanConnected = () => {
    const targets: Array<{ ecosystem: 'evm' | 'solana' | 'cosmos'; normalized: string }> = []
    if (evm.status === 'connected' && evm.address) {
      targets.push({ ecosystem: 'evm', normalized: evm.address })
    }
    if (solana.status === 'connected' && solana.address) {
      targets.push({ ecosystem: 'solana', normalized: solana.address })
    }
    if (cosmos.status === 'connected' && cosmos.address) {
      targets.push({ ecosystem: 'cosmos', normalized: cosmos.address })
    }

    if (targets.length === 0) {
      openWalletModal()
      return
    }

    const first = targets[0]
    if (targets.length === 1 && first) {
      setInput(first.normalized)
    }
    void runScanForAddresses(targets)
  }

  const handleRetryChain = async (row: ChainScanResult) => {
    let refreshed: ChainScanResult
    if (row.ecosystem === 'evm' && row.chainId) {
      refreshed = await scanEvmChain(row.chainId, row.address)
    } else if (row.ecosystem === 'solana') {
      refreshed = await scanSolanaAddress(row.address)
    } else {
      refreshed = await scanCosmosAddress(row.address)
    }
    setResults((prev) => prev.map((item) => (item.id === row.id ? refreshed : item)))
  }

  const filteredResults = useMemo(() => {
    if (chainFilter === 'all') {
      return results
    }
    return results.filter((r) => r.chainKey === chainFilter)
  }, [chainFilter, results])

  const scoreSummary = useMemo(
    () => computeExposureScore(filteredResults, prices),
    [filteredResults, prices],
  )

  const handleDownloadReport = () => {
    const payload = {
      address: lastScannedTarget,
      timestamp: new Date().toISOString(),
      score: scoreSummary.score,
      note: scoreSummary.note,
      results: filteredResults.map((r) => ({
        ...r,
        balanceRaw: r.balanceRaw.toString(),
      })),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ovron-scan-${Date.now()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const circumference = 2 * Math.PI * 38
  const dashOffset = circumference * (1 - scoreSummary.score / 100)

  return (
    <div className={styles.stack}>
      <Glass className={styles.card}>
        <form className={styles.stack} onSubmit={handleSubmit}>
          <div className={styles.inputRow}>
            <input
              className={`${styles.input} ${styles.flex1}`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste any 0x…, Solana, or cosmos1… address"
              aria-label="Wallet or contract address"
            />
            <select
              className={styles.select}
              value={chainFilter}
              onChange={(e) => setChainFilter(e.target.value)}
              aria-label="Chain filter"
            >
              <option value="all">All chains</option>
              {EVM_CHAINS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
              <option value="solana">Solana</option>
              <option value="cosmos">Cosmos Hub</option>
            </select>
            <Button type="submit" variant="fill" loading={scanning}>
              Scan
            </Button>
            <Button type="button" variant="ghost" onClick={handleScanConnected}>
              Use my connected wallets
            </Button>
          </div>
          {inputError ? <p className={styles.errorText}>{inputError}</p> : null}
        </form>
      </Glass>

      {scanning ? (
        <div className={styles.list} aria-busy="true" aria-label="Scanning chains">
          <div className={styles.skeleton} />
          <div className={styles.skeleton} />
          <div className={styles.skeleton} />
        </div>
      ) : null}

      {!scanning && filteredResults.length > 0 ? (
        <>
          <Glass className={styles.scoreCard}>
            <div className={styles.gaugeWrap}>
              <svg className={styles.gaugeSvg} viewBox="0 0 92 92" aria-hidden="true">
                <defs>
                  <linearGradient id={gaugeGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ee6e57" />
                    <stop offset="50%" stopColor="#f6ae8e" />
                    <stop offset="100%" stopColor="#cee0ba" />
                  </linearGradient>
                </defs>
                <circle
                  cx="46"
                  cy="46"
                  r="38"
                  fill="none"
                  stroke="rgba(255, 200, 180, 0.12)"
                  strokeWidth="7"
                />
                <circle
                  cx="46"
                  cy="46"
                  r="38"
                  fill="none"
                  stroke={`url(#${gaugeGradId})`}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className={styles.gaugeValue}>{scoreSummary.score}</span>
            </div>

            <div className={styles.flex1}>
              <h2 className={styles.cardTitle}>Quantum safety score: {scoreSummary.score} / 100</h2>
              <p className={styles.bodyText}>{scoreSummary.note}</p>
              {scoreSummary.totalUsd !== null && scoreSummary.totalUsd > 0 ? (
                <p className={styles.muted}>
                  Estimated scanned balance:{' '}
                  {scoreSummary.totalUsd.toLocaleString('en-US', {
                    style: 'currency',
                    currency: 'USD',
                  })}
                </p>
              ) : null}
            </div>

            <Button variant="ghost" onClick={handleDownloadReport}>
              Download report (JSON)
            </Button>
          </Glass>

          <div className={styles.list}>
            {filteredResults.map((row) => {
              const usd = formatUsd(row.balanceRaw, row.unit, prices)
              const chipVariant = row.chipTone === 'plain' ? 'default' : row.chipTone
              return (
                <Glass key={`${row.id}-${row.address}`} className={styles.resultRow}>
                  <span className={styles.chainTag}>
                    <span
                      className={styles.dot}
                      style={{ background: row.dotColor }}
                      aria-hidden="true"
                    />
                    <span>{row.chainName}</span>
                  </span>

                  <Chip variant={chipVariant}>{row.statusLabel}</Chip>

                  <div>
                    <div className={styles.mono}>{row.balanceFormatted}</div>
                    {usd ? <div className={styles.muted}>{usd}</div> : null}
                  </div>

                  <div>
                    <div className={styles.bodyText}>{row.explanation}</div>
                    <div className={styles.muted}>{row.activityLabel}</div>
                  </div>

                  <div className={styles.rowActions}>
                    {row.error ? (
                      <button
                        type="button"
                        className={styles.smallButton}
                        onClick={() => void handleRetryChain(row)}
                      >
                        Retry
                      </button>
                    ) : row.classification === 'contract' && row.chainId ? (
                      <Link
                        className={styles.smallButton}
                        to={`/app/inspect?address=${row.address}&chain=${row.chainKey}`}
                      >
                        Inspect controllers
                      </Link>
                    ) : (
                      <>
                        <Link className={styles.smallButton} to="/app/vault">
                          Seal a key
                        </Link>
                        <Link
                          className={`${styles.smallButton} ${styles.smallButtonPrimary}`}
                          to={`/app/anchor?chain=${row.chainKey}`}
                        >
                          Anchor
                        </Link>
                      </>
                    )}
                  </div>
                </Glass>
              )
            })}
          </div>
        </>
      ) : null}
    </div>
  )
}

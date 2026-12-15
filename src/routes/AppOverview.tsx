import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadReceipts, type AnchorReceipt } from '../chain/receipts'
import { AddressPill } from '../components/AddressPill'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { truncateAddress } from '../lib/format'
import { usePageMeta } from '../lib/usePageMeta'
import { Identicon } from '../pq/Identicon'
import { lockVault } from '../pq/pqClient'
import { useVaultStore } from '../pq/vaultStore'
import { fetchCosmosBalance } from '../wallet/cosmos/keplr'
import { fetchEvmBalance } from '../wallet/evm/evmClient'
import { useSolanaRegistry } from '../wallet/solana/solanaRegistry'
import { useWalletStore } from '../wallet/store'
import type { Ecosystem } from '../wallet/types'
import { WalletIcon } from '../wallet/WalletIcon'
import styles from './AppPages.module.css'

export function AppOverview() {
  usePageMeta(
    'Overview — Ovron',
    'Connected wallets, local ML-DSA-65 session status, and recent mainnet anchor receipts.',
  )
  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)
  const solanaActions = useSolanaRegistry((s) => s.actions)

  const unlocked = useVaultStore((s) => s.unlocked)
  const publicKey = useVaultStore((s) => s.publicKey)
  const fingerprint = useVaultStore((s) => s.fingerprint)

  const [balances, setBalances] = useState<Partial<Record<Ecosystem, string | null>>>({})
  const [receipts] = useState<AnchorReceipt[]>(() => loadReceipts())

  useEffect(() => {
    if (evm.status === 'connected' && evm.address) {
      void fetchEvmBalance(evm.chainId ?? 1, evm.address).then((val) =>
        setBalances((prev) => ({ ...prev, evm: val })),
      )
    }
    if (solana.status === 'connected' && solana.address && solanaActions) {
      void solanaActions
        .fetchBalance(solana.address)
        .then((val) => setBalances((prev) => ({ ...prev, solana: val })))
    }
    if (cosmos.status === 'connected' && cosmos.address) {
      void fetchCosmosBalance(cosmos.address).then((val) =>
        setBalances((prev) => ({ ...prev, cosmos: val })),
      )
    }
  }, [
    cosmos.address,
    cosmos.status,
    evm.address,
    evm.chainId,
    evm.status,
    solana.address,
    solana.status,
    solanaActions,
  ])

  const cards = [
    {
      ecosystem: 'evm' as const,
      title: 'EVM',
      state: evm,
      unit: 'ETH',
      fallbackFile: 'metamask.svg',
      scanTo: evm.address ? `/app/scan?address=${evm.address}` : '/app/scan?chain=ethereum',
      anchorTo: '/app/anchor?chain=ethereum',
    },
    {
      ecosystem: 'solana' as const,
      title: 'Solana',
      state: solana,
      unit: 'SOL',
      fallbackFile: 'phantom.svg',
      scanTo: solana.address ? `/app/scan?address=${solana.address}` : '/app/scan?chain=solana',
      anchorTo: '/app/anchor?chain=solana',
    },
    {
      ecosystem: 'cosmos' as const,
      title: 'Cosmos Hub',
      state: cosmos,
      unit: 'ATOM',
      fallbackFile: 'keplr.svg',
      scanTo: cosmos.address ? `/app/scan?address=${cosmos.address}` : '/app/scan?chain=cosmos',
      anchorTo: '/app/anchor?chain=cosmos',
    },
  ]

  return (
    <div className={styles.stack}>
      <div className={styles.grid3}>
        {cards.map((card) => {
          const connected = card.state.status === 'connected' && card.state.address
          const bal = balances[card.ecosystem]
          return (
            <Glass key={card.ecosystem} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.cardTitle}>{card.title}</span>
                <WalletIcon
                  name={card.state.walletName ?? card.title}
                  runtimeIcon={card.state.walletIcon}
                  fallbackFile={card.fallbackFile}
                  sizeU={24}
                />
              </div>

              {connected && card.state.address ? (
                <>
                  <AddressPill address={card.state.address} />
                  <span className={`${styles.bodyText} ${styles.mono}`}>
                    {bal !== undefined && bal !== null ? `${bal} ${card.unit}` : `— ${card.unit}`}
                  </span>
                  <div className={styles.rowActions}>
                    <Link className={styles.smallButton} to={card.scanTo}>
                      Scan
                    </Link>
                    <Link
                      className={`${styles.smallButton} ${styles.smallButtonPrimary}`}
                      to={card.anchorTo}
                    >
                      Anchor
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className={styles.muted}>No {card.title} wallet connected yet.</p>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.smallButton}
                      onClick={() => openWalletModal(card.ecosystem)}
                    >
                      Connect
                    </button>
                  </div>
                </>
              )}
            </Glass>
          )
        })}
      </div>

      <Glass className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Post-quantum key</span>
          <Chip variant={unlocked ? 'up' : 'default'}>
            {unlocked ? 'ML-DSA-65 Unlocked' : 'None unlocked'}
          </Chip>
        </div>

        {unlocked && publicKey && fingerprint ? (
          <div className={styles.inputRow}>
            <Identicon publicKey={publicKey} size={44} />
            <div className={styles.flex1}>
              <div className={styles.mono}>{fingerprint}</div>
              <div className={styles.muted}>
                Lives in memory only; cleared when locked or closed.
              </div>
            </div>
            <button type="button" className={styles.smallButton} onClick={() => void lockVault()}>
              Lock
            </button>
            <Link className={`${styles.smallButton} ${styles.smallButtonPrimary}`} to="/app/anchor">
              Anchor proof
            </Link>
          </div>
        ) : (
          <div className={styles.rowActions}>
            <Link className={`${styles.smallButton} ${styles.smallButtonPrimary}`} to="/app/vault">
              Create
            </Link>
            <Link className={styles.smallButton} to="/app/vault?tab=import">
              Import
            </Link>
          </div>
        )}
      </Glass>

      <Glass className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Your anchors</span>
          <span className={styles.muted}>{receipts.length} stored locally</span>
        </div>

        {receipts.length === 0 ? (
          <p className={styles.muted}>No anchor receipts recorded in this browser yet.</p>
        ) : (
          <div className={styles.list}>
            {receipts.slice(0, 10).map((r) => {
              const idDisplay = r.txHash
                ? truncateAddress(r.txHash, 8, 6, '…')
                : 'Off-chain signed proof'
              return (
                <div key={`${r.createdAt}-${r.commitment}`} className={styles.resultRow}>
                  <span className={styles.cardTitle}>{r.networkName}</span>
                  <Chip variant="up">{r.fingerprint}</Chip>
                  <span className={styles.mono}>{idDisplay}</span>
                  <span className={styles.muted}>{new Date(r.createdAt).toLocaleString()}</span>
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
              )
            })}
          </div>
        )}
      </Glass>
    </div>
  )
}

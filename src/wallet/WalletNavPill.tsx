import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { truncateAddress } from '../lib/format'
import { useWalletStore } from './store'
import type { ConnectedEntry } from './WalletConnectedMenu'
import { WalletIcon } from './WalletIcon'
import styles from './WalletNavPill.module.css'

const LazyConnectedMenu = lazy(() =>
  import('./WalletConnectedMenu').then((mod) => ({ default: mod.WalletConnectedMenu })),
)

export function WalletNavPill() {
  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)

  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  const connected: ConnectedEntry[] = []
  if (evm.status === 'connected' && evm.address) {
    connected.push({
      ecosystem: 'evm',
      name: evm.walletName ?? 'MetaMask',
      address: evm.address,
      runtimeIcon: evm.walletIcon,
      fallbackFile: 'metamask.svg',
      chainId: evm.chainId ?? 1,
      explorerUrl: `https://etherscan.io/address/${evm.address}`,
    })
  }
  if (solana.status === 'connected' && solana.address) {
    const lower = (solana.walletName ?? '').toLowerCase()
    const fallbackFile = lower.includes('solflare')
      ? 'solflare.svg'
      : lower.includes('backpack')
        ? 'backpack.svg'
        : 'phantom.svg'
    connected.push({
      ecosystem: 'solana',
      name: solana.walletName ?? 'Solana',
      address: solana.address,
      runtimeIcon: solana.walletIcon,
      fallbackFile,
      explorerUrl: `https://solscan.io/account/${solana.address}`,
    })
  }
  if (cosmos.status === 'connected' && cosmos.address) {
    connected.push({
      ecosystem: 'cosmos',
      name: cosmos.walletName ?? 'Keplr',
      address: cosmos.address,
      runtimeIcon: cosmos.walletIcon,
      fallbackFile: 'keplr.svg',
      explorerUrl: `https://www.mintscan.io/cosmos/address/${cosmos.address}`,
    })
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (connected.length === 0) {
    return (
      <button type="button" className={styles.pill} onClick={() => openWalletModal()}>
        Connect wallet
      </button>
    )
  }

  const first = connected[0]
  if (!first) {
    return null
  }

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <button
        type="button"
        className={styles.pill}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.iconStack}>
          {connected.map((item) => (
            <WalletIcon
              key={item.ecosystem}
              name={item.name}
              runtimeIcon={item.runtimeIcon}
              fallbackFile={item.fallbackFile}
              sizeU={20}
              className={styles.stackedIcon}
            />
          ))}
        </span>
        <span className={styles.address}>{truncateAddress(first.address, 6, 4, '…')}</span>
        <svg
          className={[styles.chevron, open ? styles.chevronOpen : ''].filter(Boolean).join(' ')}
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 3.5 l3 3 3-3"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <Suspense fallback={null}>
          <LazyConnectedMenu connected={connected} onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { EVM_CHAINS, getEvmAddressExplorerUrl } from '../chain/chains'
import { AddressPill } from '../components/AddressPill'
import { Glass } from '../components/Glass'
import { fetchCosmosBalance } from './cosmos/keplr'
import { fetchEvmBalance, switchEvmChain } from './evm/evmClient'
import { useSolanaRegistry } from './solana/solanaRegistry'
import { useWalletStore } from './store'
import type { Ecosystem } from './types'
import { WalletIcon } from './WalletIcon'
import styles from './WalletNavPill.module.css'

const BALANCE_REFRESH_MS = 30000

export interface ConnectedEntry {
  ecosystem: Ecosystem
  name: string
  address: string
  runtimeIcon?: string
  fallbackFile: string
  explorerUrl: string | null
  chainId?: number
}

export interface WalletConnectedMenuProps {
  connected: ConnectedEntry[]
  onClose: () => void
}

export function WalletConnectedMenu({ connected, onClose }: WalletConnectedMenuProps) {
  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)
  const disconnect = useWalletStore((s) => s.disconnect)
  const solanaActions = useSolanaRegistry((s) => s.actions)

  const [balances, setBalances] = useState<Partial<Record<Ecosystem, string | null>>>({})

  const refreshBalances = useCallback(async () => {
    const tasks: Array<Promise<void>> = []

    if (evm.status === 'connected' && evm.address) {
      const addr = evm.address
      const cid = evm.chainId ?? 1
      tasks.push(
        fetchEvmBalance(cid, addr).then((val) => {
          setBalances((prev) => ({ ...prev, evm: val }))
        }),
      )
    }
    if (solana.status === 'connected' && solana.address && solanaActions) {
      const addr = solana.address
      tasks.push(
        solanaActions.fetchBalance(addr).then((val) => {
          setBalances((prev) => ({ ...prev, solana: val }))
        }),
      )
    }
    if (cosmos.status === 'connected' && cosmos.address) {
      const addr = cosmos.address
      tasks.push(
        fetchCosmosBalance(addr).then((val) => {
          setBalances((prev) => ({ ...prev, cosmos: val }))
        }),
      )
    }

    await Promise.all(tasks)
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

  useEffect(() => {
    if (connected.length === 0) {
      return
    }
    let active = true
    void Promise.resolve().then(async () => {
      if (active) {
        await refreshBalances()
      }
    })
    const intervalId = window.setInterval(() => {
      void refreshBalances()
    }, BALANCE_REFRESH_MS)
    const onFocus = () => {
      void refreshBalances()
    }
    window.addEventListener('focus', onFocus)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('focus', onFocus)
    }
  }, [connected.length, refreshBalances])

  return (
    <Glass className={styles.dropdown} role="dialog" aria-label="Connected wallets">
      {connected.map((item) => {
        const bal = balances[item.ecosystem]
        const unit = item.ecosystem === 'evm' ? 'ETH' : item.ecosystem === 'solana' ? 'SOL' : 'ATOM'
        const explorerUrl =
          item.ecosystem === 'evm'
            ? getEvmAddressExplorerUrl(item.chainId ?? 1, item.address)
            : item.explorerUrl

        return (
          <div key={item.ecosystem} className={styles.ecoBlock}>
            <div className={styles.ecoHeader}>
              <span className={styles.ecoIdentity}>
                <WalletIcon
                  name={item.name}
                  runtimeIcon={item.runtimeIcon}
                  fallbackFile={item.fallbackFile}
                  sizeU={22}
                />
                <span>{item.name}</span>
              </span>
              <span className={styles.balance}>
                {bal !== undefined && bal !== null ? `${bal} ${unit}` : `— ${unit}`}
              </span>
            </div>

            <AddressPill address={item.address} />

            {item.ecosystem === 'evm' ? (
              <div className={styles.networkGrid} role="group" aria-label="EVM networks">
                {EVM_CHAINS.map((chain) => {
                  const active = chain.id === item.chainId
                  return (
                    <button
                      key={chain.id}
                      type="button"
                      className={[styles.networkButton, active ? styles.networkActive : '']
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => void switchEvmChain(chain.id)}
                    >
                      <span
                        className={styles.networkDot}
                        style={{ background: chain.dotColor }}
                        aria-hidden="true"
                      />
                      <span>{chain.shortLabel}</span>
                    </button>
                  )
                })}
              </div>
            ) : null}

            <div className={styles.ecoActions}>
              {explorerUrl ? (
                <a
                  className={styles.explorerLink}
                  href={explorerUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  View on explorer ↗
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                className={styles.disconnectButton}
                onClick={() => {
                  void disconnect(item.ecosystem)
                }}
              >
                Disconnect
              </button>
            </div>
          </div>
        )
      })}

      <button
        type="button"
        className={styles.addButton}
        onClick={() => {
          onClose()
          openWalletModal()
        }}
      >
        + Connect another wallet
      </button>
    </Glass>
  )
}

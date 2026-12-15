import type { WalletName } from '@solana/wallet-adapter-base'
import { useEffect, useRef, useState } from 'react'
import { AddressPill } from '../components/AddressPill'
import { Chip } from '../components/Chip'
import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { useLandingModalStore } from '../sections/modalStore'
import { connectKeplr, detectKeplr, isMobileKeplrEnvironment } from './cosmos/keplr'
import { discoverEvmProvider, type DiscoveredEvmProvider } from './evm/eip6963'
import { connectEvm, getMetaMaskInstallUrl } from './evm/evmClient'
import { useSolanaRegistry } from './solana/solanaRegistry'
import { useWalletStore } from './store'
import type { Ecosystem } from './types'
import { WalletIcon } from './WalletIcon'
import styles from './ConnectModal.module.css'

const SOLANA_KNOWN = [
  { name: 'Phantom', file: 'phantom.svg', url: 'https://phantom.com/download' },
  { name: 'Solflare', file: 'solflare.svg', url: 'https://solflare.com/download' },
  { name: 'Backpack', file: 'backpack.svg', url: 'https://backpack.app/downloads' },
] as const

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

function getSolanaFallbackFile(name: string): string | undefined {
  const lower = name.toLowerCase()
  if (lower.includes('phantom')) return 'phantom.svg'
  if (lower.includes('solflare')) return 'solflare.svg'
  if (lower.includes('backpack')) return 'backpack.svg'
  return undefined
}

export function ConnectModal() {
  const modalOpen = useWalletStore((s) => s.modalOpen)
  const focusedEcosystem = useWalletStore((s) => s.focusedEcosystem)
  const closeWalletModal = useWalletStore((s) => s.closeWalletModal)
  const disconnect = useWalletStore((s) => s.disconnect)
  const evm = useWalletStore((s) => s.evm)
  const solana = useWalletStore((s) => s.solana)
  const cosmos = useWalletStore((s) => s.cosmos)
  const openSecurityModal = useLandingModalStore((s) => s.openSecurityModal)

  const solanaWallets = useSolanaRegistry((s) => s.wallets)
  const solanaActions = useSolanaRegistry((s) => s.actions)

  const [evmProvider, setEvmProvider] = useState<DiscoveredEvmProvider | null>(null)
  const [keplrDetected, setKeplrDetected] = useState(false)

  const groupRefs = useRef<Partial<Record<Ecosystem, HTMLElement | null>>>({})

  useEffect(() => {
    if (!modalOpen) {
      return
    }
    let active = true
    void discoverEvmProvider().then((found) => {
      if (active) {
        setEvmProvider(found)
      }
    })
    void detectKeplr(600).then((found) => {
      if (active) {
        setKeplrDetected(Boolean(found))
      }
    })
    return () => {
      active = false
    }
  }, [modalOpen])

  useEffect(() => {
    if (!modalOpen || !focusedEcosystem) {
      return
    }
    const target = groupRefs.current[focusedEcosystem]
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [focusedEcosystem, modalOpen])

  const evmLabel = evmProvider?.name ?? 'MetaMask'
  const evmInstall = getMetaMaskInstallUrl()
  const mobile = isMobileBrowser()

  const installedSolana = solanaWallets.filter((w) => w.installed)
  const installedSolanaNames = new Set(installedSolana.map((w) => w.name.toLowerCase()))
  const missingSolana = SOLANA_KNOWN.filter(
    (item) => !installedSolanaNames.has(item.name.toLowerCase()),
  )

  const phantomBrowseUrl =
    typeof window !== 'undefined'
      ? `https://phantom.app/ul/browse/${encodeURIComponent(window.location.href)}?ref=${encodeURIComponent(window.location.origin)}`
      : 'https://phantom.com/download'

  return (
    <Modal
      open={modalOpen}
      onClose={closeWalletModal}
      title="Connect a wallet"
      className={styles.modal}
    >
      <p className={styles.subline}>
        Connect one wallet per network. You can add the others later.
      </p>

      <div className={styles.groups}>
        {/* EVM */}
        <section
          ref={(el) => {
            groupRefs.current.evm = el
          }}
          className={[styles.group, focusedEcosystem === 'evm' ? styles.groupFocused : '']
            .filter(Boolean)
            .join(' ')}
        >
          <h3 className={styles.groupHeading}>
            EVM · Ethereum, Base, Arbitrum, Optimism, Robinhood Chain
          </h3>

          {evm.status === 'connected' && evm.address ? (
            <div className={styles.row}>
              <WalletIcon
                name={evm.walletName ?? evmLabel}
                runtimeIcon={evm.walletIcon ?? evmProvider?.icon}
                fallbackFile="metamask.svg"
              />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>{evm.walletName ?? evmLabel}</span>
                <span className={`${styles.rowSub} ${styles.detected}`}>Connected</span>
              </div>
              <div className={styles.rowRight}>
                <AddressPill address={evm.address} />
                <Chip variant="up">
                  <Icon name="check" />
                </Chip>
                <button
                  type="button"
                  className={styles.disconnectText}
                  onClick={() => void disconnect('evm')}
                >
                  Disconnect
                </button>
              </div>
            </div>
          ) : evmProvider ? (
            <button
              type="button"
              className={`${styles.row} ${styles.rowButton}`}
              onClick={() => void connectEvm()}
              disabled={evm.status === 'connecting'}
            >
              <WalletIcon
                name={evmLabel}
                runtimeIcon={evmProvider.icon}
                fallbackFile={evmProvider.isFallback ? undefined : 'metamask.svg'}
              />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>{evmLabel}</span>
                <span className={`${styles.rowSub} ${styles.detected}`}>Detected</span>
              </div>
              <div className={styles.rowRight}>
                {evm.status === 'connecting' ? (
                  <Chip className={styles.connectingChip}>
                    <span className={styles.spinner} aria-hidden="true" />
                    <span>Approve in {evmLabel}</span>
                  </Chip>
                ) : (
                  <Chip>Connect</Chip>
                )}
              </div>
            </button>
          ) : (
            <a
              className={`${styles.row} ${styles.rowButton}`}
              href={evmInstall.href}
              target="_blank"
              rel="noreferrer noopener"
            >
              <WalletIcon name="MetaMask" fallbackFile="metamask.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>MetaMask</span>
                <span className={styles.rowSub}>Not installed</span>
              </div>
              <div className={styles.rowRight}>
                <Chip>{mobile ? evmInstall.label : 'Install ↗'}</Chip>
              </div>
            </a>
          )}
        </section>

        {/* SOLANA */}
        <section
          ref={(el) => {
            groupRefs.current.solana = el
          }}
          className={[styles.group, focusedEcosystem === 'solana' ? styles.groupFocused : '']
            .filter(Boolean)
            .join(' ')}
        >
          <h3 className={styles.groupHeading}>SOLANA</h3>

          {installedSolana.map((wallet) => {
            const isConnected =
              solana.status === 'connected' && solana.walletName === wallet.name && solana.address
            const isConnecting = solana.status === 'connecting' && solana.walletName === wallet.name
            const fallbackFile = getSolanaFallbackFile(wallet.name)

            if (isConnected && solana.address) {
              return (
                <div key={wallet.name} className={styles.row}>
                  <WalletIcon
                    name={wallet.name}
                    runtimeIcon={wallet.icon}
                    fallbackFile={fallbackFile}
                  />
                  <div className={styles.rowMeta}>
                    <span className={styles.rowName}>{wallet.name}</span>
                    <span className={`${styles.rowSub} ${styles.detected}`}>Connected</span>
                  </div>
                  <div className={styles.rowRight}>
                    <AddressPill address={solana.address} />
                    <button
                      type="button"
                      className={styles.disconnectText}
                      onClick={() => void disconnect('solana')}
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              )
            }

            return (
              <button
                key={wallet.name}
                type="button"
                className={`${styles.row} ${styles.rowButton}`}
                onClick={() => solanaActions?.connectWallet(wallet.name as WalletName)}
                disabled={solana.status === 'connecting'}
              >
                <WalletIcon
                  name={wallet.name}
                  runtimeIcon={wallet.icon}
                  fallbackFile={fallbackFile}
                />
                <div className={styles.rowMeta}>
                  <span className={styles.rowName}>{wallet.name}</span>
                  <span className={`${styles.rowSub} ${styles.detected}`}>Detected</span>
                </div>
                <div className={styles.rowRight}>
                  {isConnecting ? (
                    <Chip className={styles.connectingChip}>
                      <span className={styles.spinner} aria-hidden="true" />
                      <span>Approve in {wallet.name}</span>
                    </Chip>
                  ) : (
                    <Chip>Connect</Chip>
                  )}
                </div>
              </button>
            )
          })}

          {mobile && installedSolana.length === 0 ? (
            <a
              className={`${styles.row} ${styles.rowButton}`}
              href={phantomBrowseUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              <WalletIcon name="Phantom" fallbackFile="phantom.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>Phantom</span>
                <span className={styles.rowSub}>Not installed</span>
              </div>
              <div className={styles.rowRight}>
                <Chip>Open in Phantom</Chip>
              </div>
            </a>
          ) : null}

          {missingSolana.map((entry) => (
            <a
              key={entry.name}
              className={`${styles.row} ${styles.rowButton}`}
              href={entry.url}
              target="_blank"
              rel="noreferrer noopener"
            >
              <WalletIcon name={entry.name} fallbackFile={entry.file} />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>{entry.name}</span>
                <span className={styles.rowSub}>Not installed</span>
              </div>
              <div className={styles.rowRight}>
                <Chip>Install ↗</Chip>
              </div>
            </a>
          ))}
        </section>

        {/* COSMOS HUB */}
        <section
          ref={(el) => {
            groupRefs.current.cosmos = el
          }}
          className={[styles.group, focusedEcosystem === 'cosmos' ? styles.groupFocused : '']
            .filter(Boolean)
            .join(' ')}
        >
          <h3 className={styles.groupHeading}>COSMOS HUB</h3>

          {cosmos.status === 'connected' && cosmos.address ? (
            <div className={styles.row}>
              <WalletIcon name="Keplr" fallbackFile="keplr.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>{cosmos.walletName ?? 'Keplr'}</span>
                <span className={`${styles.rowSub} ${styles.detected}`}>Connected</span>
              </div>
              <div className={styles.rowRight}>
                <AddressPill address={cosmos.address} />
                <button
                  type="button"
                  className={styles.disconnectText}
                  onClick={() => void disconnect('cosmos')}
                >
                  Disconnect
                </button>
              </div>
            </div>
          ) : keplrDetected ? (
            <button
              type="button"
              className={`${styles.row} ${styles.rowButton}`}
              onClick={() => void connectKeplr()}
              disabled={cosmos.status === 'connecting'}
            >
              <WalletIcon name="Keplr" fallbackFile="keplr.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>Keplr</span>
                <span className={`${styles.rowSub} ${styles.detected}`}>Detected</span>
              </div>
              <div className={styles.rowRight}>
                {cosmos.status === 'connecting' ? (
                  <Chip className={styles.connectingChip}>
                    <span className={styles.spinner} aria-hidden="true" />
                    <span>Approve in Keplr</span>
                  </Chip>
                ) : (
                  <Chip>Connect</Chip>
                )}
              </div>
            </button>
          ) : isMobileKeplrEnvironment() ? (
            <div className={styles.row}>
              <WalletIcon name="Keplr" fallbackFile="keplr.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>Keplr</span>
                <span className={styles.rowSub}>
                  Open this page in the Keplr app&apos;s browser
                </span>
              </div>
            </div>
          ) : (
            <a
              className={`${styles.row} ${styles.rowButton}`}
              href="https://www.keplr.app/get"
              target="_blank"
              rel="noreferrer noopener"
            >
              <WalletIcon name="Keplr" fallbackFile="keplr.svg" />
              <div className={styles.rowMeta}>
                <span className={styles.rowName}>Keplr</span>
                <span className={styles.rowSub}>Not installed</span>
              </div>
              <div className={styles.rowRight}>
                <Chip>Install ↗</Chip>
              </div>
            </a>
          )}
        </section>
      </div>

      <p className={styles.footer}>
        Ovron never asks for your seed phrase and never requests token approvals.
        <button
          type="button"
          className={styles.securityLink}
          onClick={() => {
            closeWalletModal()
            openSecurityModal()
          }}
        >
          Security model
        </button>
      </p>
    </Modal>
  )
}

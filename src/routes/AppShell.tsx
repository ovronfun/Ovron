import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { OvronMark } from '../components/OvronMark'
import { lockVault } from '../pq/pqClient'
import { useVaultStore } from '../pq/vaultStore'
import { SceneStack } from '../scene/SceneStack'
import { WalletNavPill } from '../wallet/WalletNavPill'
import styles from './AppShell.module.css'

const NAV_ITEMS: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/app', label: 'Overview', icon: 'layers', end: true },
  { to: '/app/scan', label: 'Scanner', icon: 'radar' },
  { to: '/app/vault', label: 'Vault', icon: 'shield-key' },
  { to: '/app/anchor', label: 'Anchor', icon: 'anchor' },
  { to: '/app/inspect', label: 'Inspector', icon: 'graph-nodes' },
]

function resolveTitle(pathname: string): string {
  if (pathname.startsWith('/app/scan')) return 'Scanner'
  if (pathname.startsWith('/app/vault')) return 'Vault'
  if (pathname.startsWith('/app/anchor')) return 'Anchor'
  if (pathname.startsWith('/app/inspect')) return 'Inspector'
  return 'Overview'
}

export function AppShell() {
  const location = useLocation()
  const unlocked = useVaultStore((s) => s.unlocked)
  const fingerprint = useVaultStore((s) => s.fingerprint)

  const pageTitle = resolveTitle(location.pathname)

  return (
    <>
      <a href="#app-main" className="skipLink">
        Skip to content
      </a>
      <SceneStack mode="app" />
      <div className={styles.shell}>
        <aside className={styles.sidebar} aria-label="App navigation">
          <Link className={styles.brandLink} to="/">
            <OvronMark size={28} wordmark />
          </Link>

          <nav className={styles.nav} aria-label="Workspace">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                }
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className={styles.sessionBox}>
            <span className={styles.sessionHeading}>Session</span>
            <div className={styles.sessionStatus}>
              <span
                className={[styles.sessionDot, unlocked ? styles.sessionDotUnlocked : '']
                  .filter(Boolean)
                  .join(' ')}
                aria-hidden="true"
              />
              <span>{unlocked ? 'Key unlocked' : 'Vault locked'}</span>
            </div>
            {unlocked && fingerprint ? (
              <>
                <span className={styles.fingerprint}>{fingerprint}</span>
                <button
                  type="button"
                  className={styles.lockButton}
                  onClick={() => void lockVault()}
                >
                  Lock
                </button>
              </>
            ) : (
              <Link className={styles.lockButton} to="/app/vault">
                Open Vault
              </Link>
            )}
          </div>
        </aside>

        <div className={styles.contentCol}>
          <header className={styles.topBar}>
            <h1 className={styles.pageTitle}>{pageTitle}</h1>
            <div className={styles.topActions}>
              <WalletNavPill />
            </div>
          </header>

          <main id="app-main" tabIndex={-1} className={styles.main}>
            <div key={location.pathname} className={styles.pageEnter}>
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </>
  )
}

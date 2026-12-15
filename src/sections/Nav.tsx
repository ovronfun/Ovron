import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, getButtonClassName } from '../components/Button'
import { Glass } from '../components/Glass'
import { Icon, type IconName } from '../components/Icon'
import { OvronMark } from '../components/OvronMark'
import { useSceneStore } from '../scene/sceneStore'
import { useWalletStore } from '../wallet/store'
import { WalletNavPill } from '../wallet/WalletNavPill'
import { useLandingModalStore } from './modalStore'
import styles from './Nav.module.css'

type DropdownId = 'product' | 'ecosystems' | 'resources'

interface DropdownItem {
  label: string
  description: string
  icon: IconName
  to?: string
  hash?: string
  action?: 'security'
}

const DROPDOWNS: Record<DropdownId, { label: string; items: DropdownItem[] }> = {
  product: {
    label: 'Product',
    items: [
      {
        label: 'Scanner',
        description: 'Check any address for key exposure',
        icon: 'radar',
        to: '/app/scan',
      },
      {
        label: 'Vault',
        description: 'Create a post-quantum key on your device',
        icon: 'shield-key',
        to: '/app/vault',
      },
      {
        label: 'Anchor',
        description: 'Write the proof on mainnet',
        icon: 'anchor',
        to: '/app/anchor',
      },
      {
        label: 'Inspector',
        description: 'Map who controls a contract',
        icon: 'graph-nodes',
        to: '/app/inspect',
      },
    ],
  },
  ecosystems: {
    label: 'Ecosystems',
    items: [
      {
        label: 'Ethereum & L2s',
        description: 'Ethereum, Base, Arbitrum, Optimism',
        icon: 'layers',
        to: '/app/scan?chain=ethereum',
      },
      {
        label: 'Solana',
        description: 'Phantom, Solflare, Backpack',
        icon: 'radar',
        to: '/app/scan?chain=solana',
      },
      {
        label: 'Cosmos Hub',
        description: 'Keplr',
        icon: 'graph-nodes',
        to: '/app/scan?chain=cosmos',
      },
      {
        label: 'Robinhood Chain',
        description: 'Chain 4663',
        icon: 'link',
        to: '/app/scan?chain=robinhood',
      },
    ],
  },
  resources: {
    label: 'Resources',
    items: [
      {
        label: 'How it works',
        description: 'Three steps from scan to mainnet proof',
        icon: 'code',
        hash: '#modules',
      },
      {
        label: 'Security model',
        description: 'Local keygen, limits, and non-custodial guarantees',
        icon: 'lock',
        action: 'security',
      },
    ],
  },
}

const DROPDOWN_ORDER: DropdownId[] = ['product', 'ecosystems', 'resources']

function ChevronGlyph({ open }: { open: boolean }) {
  return (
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
  )
}

export function Nav() {
  const navScrolled = useSceneStore((s) => s.navScrolled)
  const openWalletModal = useWalletStore((s) => s.openWalletModal)
  const openSecurityModal = useLandingModalStore((s) => s.openSecurityModal)

  const location = useLocation()
  const navigate = useNavigate()
  const routeKey = `${location.pathname}${location.search}${location.hash}`

  const [menuState, setMenuState] = useState<{ id: DropdownId; route: string } | null>(null)
  const [mobileSheetState, setMobileSheetState] = useState<string | null>(null)
  const [mobileAccordion, setMobileAccordion] = useState<DropdownId | null>('product')
  const openMenu = menuState?.route === routeKey ? menuState.id : null
  const mobileOpen = mobileSheetState === routeKey

  const setOpenMenu = useCallback(
    (next: DropdownId | null) => {
      setMenuState(next ? { id: next, route: routeKey } : null)
    },
    [routeKey],
  )

  const navRef = useRef<HTMLElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const mobileTriggerRef = useRef<HTMLButtonElement>(null)
  const touchStartYRef = useRef<number | null>(null)
  const hoverTimerRef = useRef<number | null>(null)
  const triggerRefs = useRef<Partial<Record<DropdownId, HTMLButtonElement | null>>>({})
  const itemRefs = useRef<Partial<Record<DropdownId, Array<HTMLElement | null>>>>({})

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuState(null)
      }
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuState((prev) => {
          if (prev) {
            triggerRefs.current[prev.id]?.focus()
          }
          return null
        })
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      clearHoverTimer()
    }
  }, [clearHoverTimer])

  useEffect(() => {
    if (!mobileOpen || typeof document === 'undefined') {
      return
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusables = sheetRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])',
    )
    focusables?.[0]?.focus()

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileSheetState(null)
        mobileTriggerRef.current?.focus()
        return
      }
      if (event.key === 'Tab' && sheetRef.current) {
        const list = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
        )
        const first = list[0]
        const last = list[list.length - 1]
        if (!first || !last) return
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [mobileOpen])

  const scheduleHoverOpen = (id: DropdownId) => {
    clearHoverTimer()
    hoverTimerRef.current = window.setTimeout(() => {
      setOpenMenu(id)
    }, 120)
  }

  const scheduleHoverClose = () => {
    clearHoverTimer()
    hoverTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null)
    }, 120)
  }

  const focusMenuItem = (id: DropdownId, index: number) => {
    const list = itemRefs.current[id]
    if (!list || list.length === 0) {
      return
    }
    const clamped = ((index % list.length) + list.length) % list.length
    list[clamped]?.focus()
  }

  const handleTriggerKeyDown = (id: DropdownId, event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setOpenMenu(id)
        window.requestAnimationFrame(() => focusMenuItem(id, 0))
      }
    }
  }

  const handleMenuKeyDown = (id: DropdownId, event: KeyboardEvent<HTMLDivElement>) => {
    const list = itemRefs.current[id] ?? []
    const currentIndex = list.findIndex((el) => el === document.activeElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusMenuItem(id, currentIndex + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusMenuItem(id, currentIndex <= 0 ? list.length - 1 : currentIndex - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusMenuItem(id, 0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusMenuItem(id, list.length - 1)
    }
  }

  const handleItemAction = (item: DropdownItem) => {
    setOpenMenu(null)
    if (item.action === 'security') {
      openSecurityModal()
      return
    }
    if (item.hash) {
      const target = document.getElementById(item.hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
      } else {
        void navigate(`/${item.hash}`)
      }
    }
  }

  return (
    <header
      ref={navRef}
      data-in="nav"
      className={[styles.nav, navScrolled ? styles.scrolled : ''].filter(Boolean).join(' ')}
    >
      <a
        href="#top"
        className={styles.brandLink}
        onClick={(event) => {
          if (location.pathname === '/') {
            event.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }
        }}
      >
        <OvronMark size={34} glow animated />
        <span className={styles.wordmark}>Ovron</span>
      </a>

      <nav className={styles.centerMenu} aria-label="Primary">
        {DROPDOWN_ORDER.map((id) => {
          const group = DROPDOWNS[id]
          const isOpen = openMenu === id
          return (
            <div
              key={id}
              className={styles.menuGroup}
              onMouseEnter={() => scheduleHoverOpen(id)}
              onMouseLeave={scheduleHoverClose}
            >
              <button
                ref={(el) => {
                  triggerRefs.current[id] = el
                }}
                type="button"
                className={[styles.menuItem, isOpen ? styles.menuItemOpen : '']
                  .filter(Boolean)
                  .join(' ')}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                onClick={() => setOpenMenu(isOpen ? null : id)}
                onKeyDown={(e) => handleTriggerKeyDown(id, e)}
              >
                <span>{group.label}</span>
                <ChevronGlyph open={isOpen} />
              </button>

              <div
                className={[styles.dropdownWrap, isOpen ? styles.dropdownOpen : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <Glass
                  className={styles.dropdown}
                  role="menu"
                  aria-label={group.label}
                  onKeyDown={(e) => handleMenuKeyDown(id, e)}
                >
                  {group.items.map((item, idx) => {
                    const setItemRef = (el: HTMLElement | null) => {
                      const items = itemRefs.current[id] ?? []
                      items[idx] = el
                      itemRefs.current[id] = items
                    }

                    const content = (
                      <>
                        <Icon name={item.icon} className={styles.rowIcon} />
                        <span className={styles.rowText}>
                          <span className={styles.rowTitle}>{item.label}</span>
                          <span className={styles.rowDesc}>{item.description}</span>
                        </span>
                      </>
                    )

                    if (item.to) {
                      return (
                        <Link
                          key={item.label}
                          ref={setItemRef}
                          to={item.to}
                          role="menuitem"
                          tabIndex={isOpen ? 0 : -1}
                          className={styles.dropdownRow}
                          onClick={() => setOpenMenu(null)}
                        >
                          {content}
                        </Link>
                      )
                    }

                    return (
                      <button
                        key={item.label}
                        ref={setItemRef}
                        type="button"
                        role="menuitem"
                        tabIndex={isOpen ? 0 : -1}
                        className={styles.dropdownRow}
                        onClick={() => handleItemAction(item)}
                      >
                        {content}
                      </button>
                    )
                  })}
                </Glass>
              </div>
            </div>
          )
        })}

        <button type="button" className={styles.menuItem} onClick={openSecurityModal}>
          Security
        </button>
      </nav>

      <div className={styles.rightGroup}>
        <a
          className={styles.xIcon}
          href="https://x.com/Ovron_fun"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ovron on X"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a
          className={styles.xIcon}
          href="https://github.com/ovronfun/Ovron"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ovron on GitHub"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
          </svg>
        </a>
        <a
          className={styles.xIcon}
          href="https://github.com/Oaktron/Oaktron"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Oaktron on GitHub"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
          </svg>
        </a>
        <Link className={styles.scanLink} to="/app/scan">
          Scan free
        </Link>
        <div className={styles.desktopWalletWrap}>
          <WalletNavPill />
        </div>
        <Link className={`${styles.pill} ${styles.launchPill}`} to="/app">
          Launch App
        </Link>
        <button
          ref={mobileTriggerRef}
          type="button"
          className={styles.mobileMenuButton}
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileSheetState(mobileOpen ? null : routeKey)}
        >
          <Icon name="menu" />
        </button>
      </div>

      {mobileOpen && typeof document !== 'undefined'
        ? createPortal(
            <Glass
              ref={sheetRef}
              className={styles.mobileSheet}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              onTouchStart={(e) => {
                touchStartYRef.current = e.touches[0]?.clientY ?? null
              }}
              onTouchEnd={(e) => {
                const startY = touchStartYRef.current
                const endY = e.changedTouches[0]?.clientY
                touchStartYRef.current = null
                if (startY !== null && endY !== undefined && endY - startY < -50) {
                  setMobileSheetState(null)
                }
              }}
            >
              <div className={styles.mobileSheetHeader}>
                <OvronMark size={28} wordmark />
                <button
                  type="button"
                  className={styles.mobileClose}
                  aria-label="Close menu"
                  onClick={() => {
                    setMobileSheetState(null)
                    mobileTriggerRef.current?.focus()
                  }}
                >
                  <Icon name="close" />
                </button>
              </div>

              {DROPDOWN_ORDER.map((id) => {
                const group = DROPDOWNS[id]
                const expanded = mobileAccordion === id
                return (
                  <div key={id} className={styles.accordionGroup}>
                    <button
                      type="button"
                      className={styles.accordionTrigger}
                      aria-expanded={expanded}
                      onClick={() => setMobileAccordion(expanded ? null : id)}
                    >
                      <span>{group.label}</span>
                      <ChevronGlyph open={expanded} />
                    </button>
                    {expanded ? (
                      <div className={styles.accordionPanel}>
                        {group.items.map((item) =>
                          item.to ? (
                            <Link
                              key={item.label}
                              to={item.to}
                              className={styles.accordionItem}
                              onClick={() => setMobileSheetState(null)}
                            >
                              <Icon name={item.icon} />
                              <span>{item.label}</span>
                            </Link>
                          ) : (
                            <button
                              key={item.label}
                              type="button"
                              className={styles.accordionItem}
                              onClick={() => {
                                setMobileSheetState(null)
                                handleItemAction(item)
                              }}
                            >
                              <Icon name={item.icon} />
                              <span>{item.label}</span>
                            </button>
                          ),
                        )}
                      </div>
                    ) : null}
                  </div>
                )
              })}

              <button
                type="button"
                className={styles.accordionTrigger}
                onClick={() => {
                  setMobileSheetState(null)
                  openSecurityModal()
                }}
              >
                <span>Security</span>
              </button>

              <div className={styles.mobileSheetActions}>
                <Button
                  variant="fill"
                  className={styles.mobileFullAction}
                  onClick={() => {
                    setMobileSheetState(null)
                    openWalletModal()
                  }}
                >
                  Connect wallet
                </Button>
                <Link
                  to="/app"
                  className={getButtonClassName('ghost', styles.mobileFullAction)}
                  onClick={() => setMobileSheetState(null)}
                >
                  Launch App
                </Link>
              </div>
            </Glass>,
            document.body,
          )
        : null}
    </header>
  )
}

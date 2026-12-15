import { Link } from 'react-router-dom'
import { Button, getButtonClassName } from '../components/Button'
import { SerifAccent } from '../components/SerifAccent'
import { useWalletStore } from '../wallet/store'
import styles from './Hero.module.css'

export function Hero() {
  const openWalletModal = useWalletStore((s) => s.openWalletModal)

  const handleScrollToStatement = () => {
    const statement = document.getElementById('statement')
    statement?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="hero" aria-labelledby="hero-heading" className={styles.hero}>
      <h1 id="hero-heading" className={styles.headline}>
        <span className={styles.lineMask}>
          <span className={styles.lineInner} data-in="hero-line-1">
            Sign past the
          </span>
        </span>
        <span className={styles.lineMask}>
          <span className={styles.lineInner} data-in="hero-line-2">
            <SerifAccent>quantum</SerifAccent> era.
          </span>
        </span>
      </h1>

      <p className={styles.subline} data-in="hero-sub">
        <span className={styles.mintDot} aria-hidden="true" />
        <span>Ovron · Post-Quantum Authority Layer</span>
      </p>

      <div className={styles.buttons} data-in="hero-buttons">
        <Link className={getButtonClassName('fill')} to="/app/scan">
          Scan a wallet — free
        </Link>
        <Button variant="ghost" onClick={() => openWalletModal()}>
          Connect wallet
        </Button>
      </div>

      <p className={styles.proofLine} data-in="hero-proof">
        {'ML-DSA-65  ·  NIST FIPS 204  ·  keys never leave your device'}
      </p>

      <button
        type="button"
        className={styles.scrollCard}
        data-in="hero-scroll"
        onClick={handleScrollToStatement}
      >
        <span>
          Scroll down
          <br />
          &amp; seal it
        </span>
        <svg className={styles.scrollArrow} viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <path
            d="M11 3 v15 M5 12 l6 6 6 -6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </section>
  )
}

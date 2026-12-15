import { Link } from 'react-router-dom'
import { Button, getButtonClassName } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { Lede } from '../components/Lede'
import { OvronMark } from '../components/OvronMark'
import { Reveal } from '../components/Reveal'
import { SerifAccent } from '../components/SerifAccent'
import { useWalletStore } from '../wallet/store'
import { useLandingModalStore } from './modalStore'
import styles from './CtaFooter.module.css'

export function CtaFooter() {
  const openWalletModal = useWalletStore((s) => s.openWalletModal)
  const openSecurityModal = useLandingModalStore((s) => s.openSecurityModal)

  const handleScrollToModules = () => {
    const modules = document.getElementById('modules')
    modules?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="end" aria-labelledby="end-heading" className={styles.end}>
      <Reveal className={styles.ctaWrap}>
        <Glass className={styles.ctaPanel}>
          <div className={styles.ctaTopHighlight} aria-hidden="true" />
          <h2 id="end-heading" className={styles.ctaHeadline}>
            Seal Your Keys
            <br />
            <SerifAccent>Before</SerifAccent> Q-Day.
          </h2>
          <Lede className={styles.ctaLede}>
            Scan any address for free. Seal and anchor your post-quantum key on mainnet in one
            signature.
          </Lede>
          <div className={styles.ctaButtons}>
            <Link className={getButtonClassName('fill')} to="/app">
              Launch App
            </Link>
            <Button variant="ghost" onClick={() => openWalletModal()}>
              Connect wallet
            </Button>
          </div>
          <p className={styles.ctaNote}>
            {'Keys stay on your device  ·  Signed in your wallet  ·  Mainnet only'}
          </p>
        </Glass>
      </Reveal>

      <footer className={styles.footer}>
        <div className={styles.linkGrid}>
          <div className={styles.brandCol}>
            <div className={styles.brandRow}>
              <OvronMark size={28} />
              <span className={styles.brandWordmark}>Ovron</span>
            </div>
            <p className={styles.brandCopy}>
              Post-quantum authority for the wallets and contracts that matter, from first scan to
              on-chain proof.
            </p>
            <Chip variant="live" className={styles.liveChip}>
              Mainnet ready
            </Chip>
            <div className={styles.socials}>
              <a
                className={styles.xLink}
                href="https://x.com/Ovron_fun"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ovron on X"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>@Ovron_fun</span>
              </a>
              <a
                className={styles.xLink}
                href="https://github.com/ovronfun/Ovron"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ovron on GitHub"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                </svg>
                <span>ovronfun/Ovron</span>
              </a>
              <a
                className={styles.xLink}
                href="https://github.com/Oaktron/Oaktron"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Oaktron on GitHub"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
                </svg>
                <span>Oaktron/Oaktron</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className={styles.colHeading}>PRODUCT</h3>
            <ul className={styles.colList}>
              <li>
                <Link className={styles.colLink} to="/app/scan">
                  Scanner
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/vault">
                  Vault
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/anchor">
                  Anchor
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/inspect">
                  Inspector
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className={styles.colHeading}>ECOSYSTEMS</h3>
            <ul className={styles.colList}>
              <li>
                <Link className={styles.colLink} to="/app/scan?chain=ethereum">
                  Ethereum &amp; L2s
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/scan?chain=solana">
                  Solana
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/scan?chain=cosmos">
                  Cosmos Hub
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/app/scan?chain=robinhood">
                  Robinhood Chain
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className={styles.colHeading}>RESOURCES</h3>
            <ul className={styles.colList}>
              <li>
                <button type="button" className={styles.colLink} onClick={handleScrollToModules}>
                  How it works
                </button>
              </li>
              <li>
                <button type="button" className={styles.colLink} onClick={openSecurityModal}>
                  Security model
                </button>
              </li>
              <li>
                <a
                  className={styles.colLink}
                  href="/brand/ovron-mark.png"
                  download="ovron-mark.png"
                >
                  Brand kit
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className={styles.colHeading}>LEGAL</h3>
            <ul className={styles.colList}>
              <li>
                <Link className={styles.colLink} to="/privacy">
                  Privacy
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/terms">
                  Terms
                </Link>
              </li>
              <li>
                <Link className={styles.colLink} to="/disclosures">
                  Disclosures
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.legalBar}>
          <div className={styles.legalLinks}>
            <Link className={styles.legalLink} to="/privacy">
              Privacy
            </Link>
            <Link className={styles.legalLink} to="/terms">
              Terms
            </Link>
            <Link className={styles.legalLink} to="/disclosures">
              Disclosures
            </Link>
          </div>
        </div>

        <div className={styles.giantWordmark} aria-hidden="true">
          Ovron
        </div>
      </footer>
    </section>
  )
}

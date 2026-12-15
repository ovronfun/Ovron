import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { AccentText } from '../components/AccentText'
import { ArrowLink } from '../components/ArrowLink'
import { getButtonClassName } from '../components/Button'
import { CodeType } from '../components/CodeType'
import { Glass } from '../components/Glass'
import { Icon, type IconName } from '../components/Icon'
import { Lede } from '../components/Lede'
import { Reveal } from '../components/Reveal'
import { SerifAccent } from '../components/SerifAccent'
import { useReducedMotion } from '../lib/motion'
import styles from './Modules.module.css'

const ANCHOR_JSON = `{
  "v": 1,
  "algo": "ML-DSA-65",
  "standard": "NIST FIPS 204",
  "pk_bytes": 1952,
  "commitment": "0x9c4e1b7d02f36a85c1e94d0b7a2f5c68e13d9b40a76f2c18e5b3d94a0c71a17f",
  "signer": "0xa11c4fd27b9e03c56d81fb2e7a0c9d4513e9f2b8",
  "chain": "eip155:1",
  "memo": "ovron:anchor:v1",
  "keys_on_device": true
}`

interface ModuleCardSpec {
  index: string
  icon: IconName
  eyebrow: string
  title: string
  body: string
  metricLabel: string
  metricValue: string
  cta: string
  to: string
  lead?: boolean
  delay: number
}

const MODULE_CARDS: ModuleCardSpec[] = [
  {
    index: '01',
    icon: 'radar',
    eyebrow: 'SCANNER',
    title: 'See What Quantum Sees',
    body: 'Every address that has ever signed a transaction has published its public key. See which of yours have, and what they hold.',
    metricLabel: 'Chains covered',
    metricValue: '5',
    cta: 'Scan now',
    to: '/app/scan',
    lead: true,
    delay: 0,
  },
  {
    index: '02',
    icon: 'shield-key',
    eyebrow: 'VAULT',
    title: 'Keys That Never Leave',
    body: 'An ML-DSA-65 keypair generated in your browser, encrypted with your passphrase, and saved as a keyfile only you hold.',
    metricLabel: 'Private key sent',
    metricValue: '0 bytes',
    cta: 'Open Vault',
    to: '/app/vault',
    delay: 80,
  },
  {
    index: '03',
    icon: 'anchor',
    eyebrow: 'ANCHOR',
    title: 'Proof on Mainnet',
    body: 'One transaction binds your wallet to your post-quantum key: a 32-byte commitment written on-chain.',
    metricLabel: 'Signatures needed',
    metricValue: '1',
    cta: 'Anchor now',
    to: '/app/anchor',
    delay: 160,
  },
]

const STEPS = [
  {
    counter: '01',
    lead: 'Connect your wallet',
    body: 'MetaMask, Phantom or Keplr. Nothing new to install.',
    delay: 0,
  },
  {
    counter: '02',
    lead: 'Scan your exposure',
    body: 'See which keys are public and what sits behind them.',
    delay: 150,
  },
  {
    counter: '03',
    lead: 'Seal and anchor',
    body: 'Create the post-quantum key, then anchor its proof in one signature.',
    delay: 300,
  },
] as const

export function Modules() {
  const reduced = useReducedMotion()
  const stepsRef = useRef<HTMLOListElement>(null)
  const [stepsRevealed, setStepsRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined' || reduced,
  )

  useEffect(() => {
    if (stepsRevealed || !stepsRef.current || typeof IntersectionObserver === 'undefined') {
      return
    }
    const element = stepsRef.current
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStepsRevealed(true)
          observer.unobserve(element)
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [stepsRevealed])

  const handleCardPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }

  return (
    <section id="modules" aria-labelledby="modules-heading" className={styles.modules}>
      <div className={styles.splitRow}>
        <Reveal>
          <div>
            <h2 id="modules-heading" className={styles.headline}>
              Scan the exposure, seal the key, anchor the proof,{' '}
              <AccentText>
                then <SerifAccent>rest.</SerifAccent>
              </AccentText>
            </h2>
            <Lede className={styles.lede}>
              Ovron works with the wallet you already use. No new seed phrase, no bridge, no
              custody: your post-quantum key is born and encrypted in this browser tab.
            </Lede>
            <div className={styles.buttons}>
              <Link className={getButtonClassName('light')} to="/app/scan">
                Open the Scanner
              </Link>
            </div>
          </div>
        </Reveal>

        <Reveal>
          <div className={styles.codeBlock} aria-hidden="true">
            <div className={styles.codeHeader}>
              <span>ovron.anchor.json</span>
              <span>ML-DSA-65</span>
            </div>
            <CodeType code={ANCHOR_JSON} />
            <div className={styles.codeFooter}>
              <span>anchor eip155:1</span>
              <span className={styles.sealedStatus}>
                <span className={styles.liveDot} />
                <span>sealed</span>
              </span>
            </div>
          </div>
        </Reveal>
      </div>

      <div className={styles.cardGrid}>
        {MODULE_CARDS.map((card) => (
          <Reveal key={card.index} delay={card.delay} className={styles.cardReveal}>
            <Glass
              className={[styles.card, card.lead ? styles.cardLead : ''].filter(Boolean).join(' ')}
              onPointerMove={handleCardPointerMove}
            >
              <div className={styles.cardTop}>
                <span className={styles.cardIndex}>{card.index}</span>
                <Icon name={card.icon} />
              </div>

              <div className={styles.cardEyebrow}>{card.eyebrow}</div>
              <h3 className={styles.cardTitle}>{card.title}</h3>
              <p className={styles.cardBody}>{card.body}</p>

              <div className={styles.cardMeta}>
                <div>
                  <span className={styles.metricLabel}>{card.metricLabel}</span>
                  <span className={styles.metricValue}>{card.metricValue}</span>
                </div>
                <ArrowLink to={card.to} className={styles.cardAction}>
                  {card.cta}
                </ArrowLink>
              </div>
            </Glass>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <ol
          ref={stepsRef}
          className={[styles.stepsList, stepsRevealed || reduced ? styles.stepsRevealed : '']
            .filter(Boolean)
            .join(' ')}
        >
          {STEPS.map((step) => (
            <li key={step.counter} className={styles.stepItem}>
              <span
                className={styles.stepHighlight}
                style={{ transitionDelay: `${step.delay}ms` }}
                aria-hidden="true"
              />
              <span className={styles.stepCounter}>{step.counter}</span>
              <div>
                <span className={styles.stepLead}>{step.lead}</span> — {step.body}
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, getButtonClassName } from '../components/Button'
import { GradientText } from '../components/GradientText'
import { Lede } from '../components/Lede'
import { Reveal } from '../components/Reveal'
import { easeOutCubic, useReducedMotion } from '../lib/motion'
import { ConsolePreview } from './ConsolePreview'
import styles from './Statement.module.css'

interface FactCell {
  prefix: string
  target: number
  suffix: string
  line1: string
  line2: string
}

const FACTS: FactCell[] = [
  {
    prefix: 'ML-DSA-',
    target: 65,
    suffix: '',
    line1: 'NIST FIPS 204,',
    line2: 'security category 3',
  },
  {
    prefix: '',
    target: 3,
    suffix: '',
    line1: 'ecosystems: EVM,',
    line2: 'Solana and Cosmos',
  },
  {
    prefix: '',
    target: 0,
    suffix: ' bytes',
    line1: 'of private key ever',
    line2: 'leave your device',
  },
  {
    prefix: '',
    target: 1,
    suffix: ' tx',
    line1: 'to anchor your',
    line2: 'post-quantum proof',
  },
]

const COUNT_DURATION_MS = 900

function FactNumber({
  prefix,
  target,
  suffix,
  active,
}: Omit<FactCell, 'line1' | 'line2'> & { active: boolean }) {
  const reduced = useReducedMotion()
  const [value, setValue] = useState(() => (reduced || target === 0 ? target : 0))

  useEffect(() => {
    if (!active || target === 0 || reduced) {
      return
    }

    let frameId = 0
    const start = performance.now()

    const step = (now: number) => {
      const progress = Math.min((now - start) / COUNT_DURATION_MS, 1)
      const current = Math.round(target * easeOutCubic(progress))
      setValue(current)
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step)
      }
    }

    frameId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frameId)
  }, [active, reduced, target])

  const displayed = reduced || target === 0 ? target : value

  return (
    <div className={styles.factValue}>
      {prefix}
      {displayed}
      {suffix}
    </div>
  )
}

export function Statement() {
  const reduced = useReducedMotion()
  const factsRef = useRef<HTMLDivElement>(null)
  const [factsRevealed, setFactsRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined' || reduced,
  )

  useEffect(() => {
    if (factsRevealed || !factsRef.current || typeof IntersectionObserver === 'undefined') {
      return
    }
    const element = factsRef.current
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setFactsRevealed(true)
          observer.unobserve(element)
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [factsRevealed])

  const handleHowItWorks = () => {
    const modules = document.getElementById('modules')
    modules?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="statement" aria-labelledby="statement-heading" className={styles.statement}>
      <Reveal>
        <h2 id="statement-heading" className={styles.headline}>
          The independent <GradientText>post-quantum authority layer</GradientText>
          <br />
          for every wallet that holds real value.
        </h2>
      </Reveal>

      <Reveal>
        <Lede className={styles.lede}>
          Find out which keys a quantum computer could read, seal a new one on your device, and
          anchor the proof on mainnet in a single signature.
        </Lede>
      </Reveal>

      <Reveal>
        <div className={styles.buttons}>
          <Link className={getButtonClassName('fill')} to="/app/scan">
            Scan a wallet
          </Link>
          <Button variant="ghost" onClick={handleHowItWorks}>
            How it works
          </Button>
        </div>
      </Reveal>

      <Reveal>
        <div ref={factsRef} className={styles.facts}>
          {FACTS.map((fact) => (
            <div key={fact.line1} className={styles.factCell}>
              <FactNumber
                prefix={fact.prefix}
                target={fact.target}
                suffix={fact.suffix}
                active={factsRevealed || reduced}
              />
              <p className={styles.factCaption}>
                {fact.line1}
                <br />
                {fact.line2}
              </p>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <ConsolePreview />
      </Reveal>
    </section>
  )
}

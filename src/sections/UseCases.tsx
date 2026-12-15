import { ArrowLink } from '../components/ArrowLink'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { Icon, type IconName } from '../components/Icon'
import { Lede } from '../components/Lede'
import { Reveal } from '../components/Reveal'
import { SerifAccent } from '../components/SerifAccent'
import styles from './UseCases.module.css'

interface UseCaseCard {
  title: string
  icon: IconName
  body: string
  chips: [string, string]
  to: string
  leftU: number
  topU: number
  delay: number
}

const USE_CASES: UseCaseCard[] = [
  {
    title: 'Treasuries & DAOs',
    icon: 'building',
    body: 'Your multisig signers have already published their keys. Know which ones, and seal a successor before you need it.',
    chips: ['Safe owners', 'Threshold map'],
    to: '/app/inspect',
    leftU: 0,
    topU: 0,
    delay: 0,
  },
  {
    title: 'Protocol Teams',
    icon: 'shield-key',
    body: 'Admin and upgrade keys are the softest target. Map every privileged role behind your contracts.',
    chips: ['Proxy admins', 'Role graph'],
    to: '/app/inspect',
    leftU: 334,
    topU: 150,
    delay: 60,
  },
  {
    title: 'Long-Term Holders',
    icon: 'lock',
    body: 'Cold storage that has ever signed is no longer cold to a quantum attacker. Check yours in seconds.',
    chips: ['Exposure score', 'Sweep plan'],
    to: '/app/scan',
    leftU: 668,
    topU: 300,
    delay: 120,
  },
  {
    title: 'Security Auditors',
    icon: 'eye',
    body: 'Hand your client an authority report they can read: who controls what, and how exposed each key is.',
    chips: ['Authority graph', 'JSON export'],
    to: '/app/inspect',
    leftU: 1002,
    topU: 450,
    delay: 180,
  },
]

export function UseCases() {
  return (
    <section id="uses" aria-labelledby="uses-heading" className={styles.uses}>
      <div className={styles.headingBlock}>
        <Reveal>
          <h2 id="uses-heading" className={styles.headline}>
            Built for anyone
            <br />
            who <SerifAccent>holds</SerifAccent> the keys.
          </h2>
        </Reveal>
        <Reveal>
          <Lede className={styles.lede}>
            Four kinds of teams, one quiet workflow. Each sees exactly what is exposed and what to
            do next.
          </Lede>
        </Reveal>
      </div>

      <div className={styles.staircase}>
        {USE_CASES.map((item) => (
          <div
            key={item.title}
            className={styles.cardReveal}
            style={{
              left: `calc(${item.leftU} * var(--u))`,
              top: `calc(${item.topU} * var(--u))`,
            }}
          >
            <Reveal delay={item.delay}>
              <Glass className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.tag}>USE CASE</span>
                  <Icon name={item.icon} />
                </div>

                <h3 className={styles.cardTitle}>{item.title}</h3>
                <p className={styles.cardBody}>{item.body}</p>

                <div className={styles.chips}>
                  <Chip>{item.chips[0]}</Chip>
                  <Chip>{item.chips[1]}</Chip>
                </div>

                <div className={styles.cardFooter}>
                  <ArrowLink to={item.to}>Explore</ArrowLink>
                </div>
              </Glass>
            </Reveal>
          </div>
        ))}
      </div>
    </section>
  )
}

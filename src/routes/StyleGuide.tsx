import { useState } from 'react'
import { AccentText } from '../components/AccentText'
import { AddressPill } from '../components/AddressPill'
import { ArrowLink } from '../components/ArrowLink'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { GradientText } from '../components/GradientText'
import { Icon, type IconName } from '../components/Icon'
import { Lede } from '../components/Lede'
import { Modal } from '../components/Modal'
import { OvronMark } from '../components/OvronMark'
import { Reveal } from '../components/Reveal'
import { SerifAccent } from '../components/SerifAccent'
import { useToastStore } from '../components/toastStore'
import styles from './StyleGuide.module.css'

const COLOR_SWATCHES = [
  { name: '--bg', value: '#0b0c12' },
  { name: '--bg-2', value: '#11131b' },
  { name: '--slate', value: '#272e3b' },
  { name: '--ink', value: '#fff4ee' },
  { name: '--ink-2', value: 'rgba(255,236,226,.72)' },
  { name: '--ink-3', value: 'rgba(255,226,212,.5)' },
  { name: '--ember', value: '#f42826' },
  { name: '--coral', value: '#ee6e57' },
  { name: '--coral-deep', value: '#e05f4f' },
  { name: '--peach', value: '#f6ae8e' },
  { name: '--cream', value: '#fecda5' },
  { name: '--mint', value: '#cee0ba' },
  { name: '--mint-2', value: '#dbebc2' },
  { name: '--grad-brand', value: 'brand gradient' },
  { name: '--glass', value: 'glass fill' },
  { name: '--chart-slate-blue', value: '#8fa3c7' },
] as const

const ALL_ICONS: IconName[] = [
  'radar',
  'shield-key',
  'anchor',
  'graph-nodes',
  'lock',
  'wallet',
  'link',
  'copy',
  'check',
  'alert',
  'external',
  'chevron-down',
  'close',
  'menu',
  'building',
  'code',
  'eye',
  'layers',
]

export function StyleGuide() {
  const [modalOpen, setModalOpen] = useState(false)
  const pushToast = useToastStore((state) => state.push)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <OvronMark size={36} animated glow wordmark />
        <ArrowLink to="/">Back to landing</ArrowLink>
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Brand mark</h2>
        <div className={styles.markComparison}>
          <OvronMark size={72} />
          <OvronMark size={72} glow animated />
          <OvronMark size={40} wordmark animated />
          <img className={styles.refImage} src="/brand/ovron-mark.png" alt="Ovron PNG reference" />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Colour tokens</h2>
        <div className={styles.swatchGrid}>
          {COLOR_SWATCHES.map((swatch) => (
            <div key={swatch.name} className={styles.swatchCard}>
              <div className={styles.swatchColor} style={{ background: `var(${swatch.name})` }} />
              <div className={styles.swatchMeta}>
                <span className={styles.swatchName}>{swatch.name}</span>
                <span className={styles.swatchValue}>{swatch.value}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Typography</h2>
        <h1 className={styles.typeHeadline}>
          Anchor <SerifAccent>post-quantum</SerifAccent> authority with{' '}
          <GradientText>ML-DSA-65</GradientText> and <AccentText>peach</AccentText> light.
        </h1>
        <Lede>
          Geist Variable weight 300 carries headlines with tight negative tracking; Instrument Serif
          italic marks focal terms; Geist Mono formats addresses, hashes, and tabular metrics.
        </Lede>
        <table className={styles.tabularTable}>
          <thead>
            <tr>
              <th>Chain</th>
              <th>Exposure Score</th>
              <th>Commitment</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Ethereum</td>
              <td>0.84</td>
              <td>0x8a3f…19c2</td>
            </tr>
            <tr>
              <td>Solana</td>
              <td>0.12</td>
              <td>7xKp…9mQw</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Buttons</h2>
        <div className={styles.row}>
          <Button variant="fill">Fill Primary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="light">Light</Button>
          <Button variant="dark">Dark</Button>
          <Button variant="fill" loading>
            Signing
          </Button>
          <Button variant="ghost" loading>
            Scanning
          </Button>
          <Button variant="fill" disabled>
            Disabled
          </Button>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Chips, Links &amp; Address Pill</h2>
        <div className={styles.row}>
          <Chip>ML-DSA-65</Chip>
          <Chip variant="up">SEALED</Chip>
          <Chip variant="down">EXPOSED</Chip>
          <Chip variant="live">MAINNET LIVE</Chip>
          <Chip variant="warn">UNANCHORED</Chip>
          <AddressPill address="0xf76792a1B4d0E23c84E918fA24c945Ca" />
          <ArrowLink to="/app/scan">Open scanner</ArrowLink>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Glass Surfaces</h2>
        <div className={styles.glassRow}>
          <Glass className={styles.glassCard}>
            <h3>Standard Glass</h3>
            <Lede>Backdrop blur 22px, warm hairline border, and soft coral-to-slate tint.</Lede>
          </Glass>
          <Glass interactive className={styles.glassCard}>
            <h3>Interactive Glass</h3>
            <Lede>Hover shifts toward --glass-hi while keeping crisp contrast on warm ink.</Lede>
          </Glass>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Line Icons</h2>
        <div className={styles.iconGrid}>
          {ALL_ICONS.map((name) => (
            <div key={name} className={styles.iconItem}>
              <Icon name={name} />
              <span>{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Modal, Toast &amp; Reveal</h2>
        <div className={styles.row}>
          <Button variant="ghost" onClick={() => setModalOpen(true)}>
            Open Modal
          </Button>
          <Button
            variant="dark"
            onClick={() =>
              pushToast({
                type: 'success',
                message: 'Commitment anchored on Ethereum mainnet.',
                explorerUrl: 'https://etherscan.io',
              })
            }
          >
            Success Toast
          </Button>
          <Button
            variant="dark"
            onClick={() =>
              pushToast({
                type: 'error',
                message: 'Wallet signature rejected by user.',
              })
            }
          >
            Error Toast
          </Button>
          <Button
            variant="dark"
            onClick={() =>
              pushToast({
                type: 'info',
                message: 'Generated local ML-DSA-65 keypair.',
              })
            }
          >
            Info Toast
          </Button>
        </div>
        <Reveal delay={80}>
          <Glass className={styles.glassCard}>
            <Lede>Reveal block animates in once when scrolled into view.</Lede>
          </Glass>
        </Reveal>
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Connect Authority">
        <Lede>
          Focus stays trapped inside this dialog until dismissed with Escape or the close button.
        </Lede>
        <div className={styles.row} style={{ marginTop: '20px' }}>
          <Button variant="fill" onClick={() => setModalOpen(false)}>
            Confirm
          </Button>
          <Button variant="ghost" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </main>
  )
}

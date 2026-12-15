import { usePageMeta } from '../lib/usePageMeta'
import { SceneStack } from '../scene/SceneStack'
import { CtaFooter } from '../sections/CtaFooter'
import { Hero } from '../sections/Hero'
import { Modules } from '../sections/Modules'
import { Nav } from '../sections/Nav'
import { Statement } from '../sections/Statement'
import { UseCases } from '../sections/UseCases'
import { useHeroEntrance } from '../sections/useHeroEntrance'
import styles from './Landing.module.css'

export function Landing() {
  usePageMeta(
    'Ovron — Post-Quantum Authority Layer',
    'Scan your wallets for quantum exposure, seal a post-quantum key on your device, and anchor the proof on mainnet.',
  )
  useHeroEntrance()

  return (
    <div id="top">
      <a href="#main-content" className="skipLink">
        Skip to content
      </a>
      <SceneStack mode="landing" />
      <Nav />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Hero />
        <Statement />
        <Modules />
        <UseCases />
        <CtaFooter />
      </main>
    </div>
  )
}

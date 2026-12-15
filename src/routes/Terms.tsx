import { ArrowLink } from '../components/ArrowLink'
import { usePageMeta } from '../lib/usePageMeta'
import { SceneStack } from '../scene/SceneStack'
import styles from './LegalPage.module.css'

export function Terms() {
  usePageMeta('Terms — Ovron', 'Ovron terms of use and non-custodial key responsibility.')
  return (
    <>
      <SceneStack mode="app" />
      <main className={styles.page}>
        <ArrowLink to="/" className={styles.backLink}>
          Back to Ovron
        </ArrowLink>
        <h1 className={styles.title}>Terms</h1>
        <p className={styles.paragraph}>
          Ovron is provided as-is without warranties of any kind. It is an independent project and
          has not yet undergone a third-party security audit; use it at your own risk.
        </p>
        <p className={styles.paragraph}>
          You are solely responsible for keeping your encrypted ML-DSA-65 keyfile and passphrase
          safe. Because Ovron has no servers, accounts, or custody, lost keyfiles or passphrases
          cannot be recovered.
        </p>
        <p className={styles.paragraph}>
          On-chain anchor transactions, network gas, and protocol fees are final and non-refundable
          once broadcast and confirmed on mainnet.
        </p>
      </main>
    </>
  )
}

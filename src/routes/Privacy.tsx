import { ArrowLink } from '../components/ArrowLink'
import { usePageMeta } from '../lib/usePageMeta'
import { SceneStack } from '../scene/SceneStack'
import styles from './LegalPage.module.css'

export function Privacy() {
  usePageMeta(
    'Privacy — Ovron',
    'Ovron privacy policy: no accounts, no tracking cookies, local keys.',
  )
  return (
    <>
      <SceneStack mode="app" />
      <main className={styles.page}>
        <ArrowLink to="/" className={styles.backLink}>
          Back to Ovron
        </ArrowLink>
        <h1 className={styles.title}>Privacy</h1>
        <p className={styles.paragraph}>
          Ovron does not use accounts, logins, or user profiles. Your post-quantum ML-DSA-65 keys
          are generated and encrypted locally in your browser tab and are never transmitted to any
          server.
        </p>
        <p className={styles.paragraph}>
          Ovron sets no tracking cookies and runs no third-party analytics unless the site operator
          explicitly adds them later. Connected wallet adapters may store connection preferences in
          your browser&apos;s local storage so your wallet stays paired between reloads.
        </p>
        <p className={styles.paragraph}>
          When you scan an address or broadcast an anchor transaction, your browser queries the
          configured RPC endpoints directly. Those RPC providers see standard network request
          metadata such as your IP address and the public addresses you look up.
        </p>
      </main>
    </>
  )
}

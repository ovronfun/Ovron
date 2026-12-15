import { ArrowLink } from '../components/ArrowLink'
import { usePageMeta } from '../lib/usePageMeta'
import { SceneStack } from '../scene/SceneStack'
import styles from './LegalPage.module.css'

export function Disclosures() {
  usePageMeta('Disclosures — Ovron', 'Ovron independence and mainnet transaction risk notice.')

  return (
    <>
      <SceneStack mode="app" />
      <main className={styles.page}>
        <ArrowLink to="/" className={styles.backLink}>
          Back to Ovron
        </ArrowLink>
        <h1 className={styles.title}>Disclosures</h1>
        <p className={styles.paragraph}>
          Nothing on Ovron is financial, investment, tax, or legal advice. Exposure scores and
          authority maps reflect public on-chain state and heuristic checks at the time of scan.
        </p>
        <p className={styles.paragraph}>
          Anchoring a key commitment requires a single mainnet transaction confirmed by your wallet.
          On-chain transactions are final and non-refundable.
        </p>
        <p className={styles.paragraph}>
          Ovron is independent and is not affiliated with, endorsed by, or sponsored by Robinhood,
          MetaMask, Phantom, Solflare, Backpack, Keplr, Ethereum, Solana, Cosmos Hub, or any other
          wallet or network named.
        </p>
      </main>
    </>
  )
}

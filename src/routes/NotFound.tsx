import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/usePageMeta'
import styles from './RoutePage.module.css'

export function NotFound() {
  usePageMeta('Not Found — Ovron', 'Page not found on Ovron.')

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Not Found</h1>
      <Link className={styles.link} to="/">
        Return to Ovron
      </Link>
    </main>
  )
}

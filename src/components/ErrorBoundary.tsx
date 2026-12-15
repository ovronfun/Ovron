import { Component, type ErrorInfo, type ReactNode } from 'react'
import { log } from '../lib/log'
import { OvronMark } from './OvronMark'
import styles from './ErrorBoundary.module.css'

export interface ErrorBoundaryProps {
  children: ReactNode
  silent?: boolean
  resetKey?: string
  onGoHome?: () => void
}

interface ErrorBoundaryState {
  hasError: boolean
}

/** Isolates render failures behind either a silent CSS fallback or a calm recovery screen. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    log.error('Render error boundary caught failure', error, info.componentStack)
  }

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  private handleGoHome = () => {
    this.setState({ hasError: false })
    if (this.props.onGoHome) {
      this.props.onGoHome()
      return
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/')
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    if (this.props.silent) {
      return null
    }

    return (
      <div className={styles.fallback} role="alert">
        <div className={styles.card}>
          <OvronMark size={40} glow />
          <p className={styles.message}>Something broke on this page.</p>
          <div className={styles.actions}>
            <button type="button" className={styles.primaryBtn} onClick={this.handleReload}>
              Reload
            </button>
            <button type="button" className={styles.ghostBtn} onClick={this.handleGoHome}>
              Go home
            </button>
          </div>
        </div>
      </div>
    )
  }
}

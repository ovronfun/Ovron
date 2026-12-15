import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '../lib/motion'
import styles from './CodeType.module.css'

const CHAR_DELAY_MS = 22
const NEWLINE_DELAY_MS = 120
const PAUSE_AFTER_DONE_MS = 3200

export interface CodeTypeProps {
  code: string
  className?: string
}

function renderHighlightedJson(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let i = 0
  let tokenId = 0

  while (i < text.length) {
    const ch = text[i] ?? ''

    if (ch === '"') {
      let end = i + 1
      while (end < text.length && text[end] !== '"') {
        if (text[end] === '\\') {
          end += 2
        } else {
          end += 1
        }
      }
      if (end < text.length) {
        end += 1
      }
      const token = text.slice(i, end)
      let lookahead = end
      while (lookahead < text.length && text[lookahead] === ' ') {
        lookahead += 1
      }
      const isKey = text[lookahead] === ':'
      nodes.push(
        <span key={tokenId++} className={isKey ? styles.key : styles.string}>
          {token}
        </span>,
      )
      i = end
      continue
    }

    if (/[0-9]/.test(ch)) {
      let end = i + 1
      while (end < text.length && /[0-9.]/.test(text[end] ?? '')) {
        end += 1
      }
      nodes.push(
        <span key={tokenId++} className={styles.number}>
          {text.slice(i, end)}
        </span>,
      )
      i = end
      continue
    }

    if (text.startsWith('true', i) || text.startsWith('false', i)) {
      const word = text.startsWith('true', i) ? 'true' : 'false'
      nodes.push(
        <span key={tokenId++} className={styles.number}>
          {word}
        </span>,
      )
      i += word.length
      continue
    }

    if (/[{}[\],:]/.test(ch)) {
      nodes.push(
        <span key={tokenId++} className={styles.punctuation}>
          {ch}
        </span>,
      )
      i += 1
      continue
    }

    let end = i + 1
    while (end < text.length && !/["0-9{}[\],:tf]/.test(text[end] ?? '')) {
      end += 1
    }
    nodes.push(text.slice(i, end))
    i = end
  }

  return nodes
}

export function CodeType({ code, className }: CodeTypeProps) {
  const containerRef = useRef<HTMLPreElement>(null)
  const reduced = useReducedMotion()
  const [charCount, setCharCount] = useState(() => (reduced ? code.length : 0))
  const [inView, setInView] = useState(false)
  const [started, setStarted] = useState(reduced)

  useEffect(() => {
    const element = containerRef.current
    if (!element || reduced || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) {
          return
        }
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.3
        setInView(visible)
        if (visible) {
          setStarted(true)
        }
      },
      { threshold: [0, 0.3] },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [reduced])

  useEffect(() => {
    if (reduced || !started || !inView) {
      return
    }

    let timeoutId = 0
    let disposed = false

    const scheduleNext = (currentCount: number) => {
      if (disposed || document.hidden) {
        return
      }
      if (currentCount >= code.length) {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !document.hidden) {
            setCharCount(0)
          }
        }, PAUSE_AFTER_DONE_MS)
        return
      }

      const prevChar = currentCount > 0 ? code[currentCount - 1] : ''
      const delay = prevChar === '\n' ? NEWLINE_DELAY_MS : CHAR_DELAY_MS
      timeoutId = window.setTimeout(() => {
        if (!disposed && !document.hidden) {
          setCharCount((prev) => prev + 1)
        }
      }, delay)
    }

    const handleVisibility = () => {
      window.clearTimeout(timeoutId)
      if (!document.hidden) {
        scheduleNext(charCount)
      }
    }

    scheduleNext(charCount)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      disposed = true
      window.clearTimeout(timeoutId)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [charCount, code, inView, reduced, started])

  const visibleText = reduced ? code : code.slice(0, charCount)

  return (
    <pre
      ref={containerRef}
      className={[styles.codeArea, className ?? ''].filter(Boolean).join(' ')}
    >
      <code>
        {renderHighlightedJson(visibleText)}
        {!reduced ? <span className={styles.caret} /> : null}
      </code>
    </pre>
  )
}

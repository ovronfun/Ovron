import { useId } from 'react'
import styles from './OvronMark.module.css'

const STAR_PATH =
  'M50 4 L66.8 33.6 L95 50 L66.8 66.4 L50 96 L33.2 66.4 L5 50 L33.2 33.6 Z M50 28 Q51.5 48.5 72 50 Q51.5 51.5 50 72 Q48.5 51.5 28 50 Q48.5 48.5 50 28 Z'

export interface OvronMarkProps {
  size?: number | string
  glow?: boolean
  animated?: boolean
  wordmark?: boolean
  className?: string
}

export function OvronMark({
  size = 28,
  glow = false,
  animated = false,
  wordmark = false,
  className,
}: OvronMarkProps) {
  const uid = useId().replace(/:/g, '')
  const leftClipId = `${uid}-left`
  const upperLeftClipId = `${uid}-upper-left`
  const rightClipId = `${uid}-right`

  const dimension = typeof size === 'number' ? `calc(${size} * var(--u))` : size
  const rootClasses = [styles.root, animated ? styles.animated : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  const svgClasses = [styles.svg, glow ? styles.glow : ''].filter(Boolean).join(' ')

  return (
    <span className={rootClasses}>
      <svg
        className={svgClasses}
        style={{ width: dimension, height: dimension }}
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden={wordmark ? true : undefined}
        role={wordmark ? undefined : 'img'}
        aria-label={wordmark ? undefined : 'Ovron'}
      >
        <defs>
          <clipPath id={leftClipId}>
            <rect x="0" y="0" width="50" height="100" />
          </clipPath>
          <clipPath id={upperLeftClipId}>
            <rect x="0" y="0" width="50" height="50" />
          </clipPath>
          <clipPath id={rightClipId}>
            <rect x="50" y="0" width="50" height="100" />
          </clipPath>
        </defs>

        <g className={styles.leftHalf}>
          <g clipPath={`url(#${leftClipId})`}>
            <path d={STAR_PATH} fill="#ee6e57" fillRule="evenodd" />
          </g>
          <g clipPath={`url(#${upperLeftClipId})`}>
            <path d={STAR_PATH} fill="#e05f4f" fillRule="evenodd" />
          </g>
        </g>

        <g className={styles.rightHalf} clipPath={`url(#${rightClipId})`}>
          <path d={STAR_PATH} fill="#f6ae8e" fillRule="evenodd" />
        </g>

        <circle className={styles.dot} cx="77" cy="22.5" r="5.8" fill="#cee0ba" />
      </svg>
      {wordmark ? (
        <span
          className={styles.wordmark}
          style={{
            fontSize: typeof size === 'number' ? `calc(${size * 0.68} * var(--u))` : undefined,
          }}
        >
          Ovron
        </span>
      ) : null}
    </span>
  )
}

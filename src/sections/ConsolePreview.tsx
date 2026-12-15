import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { Icon, type IconName } from '../components/Icon'
import { OvronMark } from '../components/OvronMark'
import { useReducedMotion } from '../lib/motion'
import {
  buildSmoothAreaPath,
  buildSmoothLinePath,
  generateSeries,
  normalizeSeriesPoints,
} from '../lib/series'
import styles from './ConsolePreview.module.css'

const WORKSPACE_ITEMS: Array<{ label: string; icon: IconName; count?: string; active?: boolean }> =
  [
    { label: 'Overview', icon: 'layers', active: true },
    { label: 'Scanner', icon: 'radar', count: '6' },
    { label: 'Vault', icon: 'shield-key' },
    { label: 'Anchors', icon: 'anchor', count: '3' },
    { label: 'Inspector', icon: 'graph-nodes' },
  ]

const CHAIN_ITEMS: Array<{ label: string; icon: IconName; count?: string }> = [
  { label: 'Ethereum', icon: 'link', count: '4' },
  { label: 'Base', icon: 'link', count: '2' },
  { label: 'Solana', icon: 'link', count: '3' },
  { label: 'Cosmos Hub', icon: 'link', count: '1' },
  { label: 'Robinhood Chain', icon: 'link' },
]

const KPI_TILES = [
  {
    label: 'Keys exposed',
    value: '7',
    chip: '+2',
    variant: 'down' as const,
    color: '#ee6e57',
    seedArgs: [14, 3, 4, 3, 5] as const,
  },
  {
    label: 'Value at risk',
    value: '$1.84M',
    chip: '−12%',
    variant: 'up' as const,
    color: '#f6ae8e',
    seedArgs: [14, 7, 18, 6, -6] as const,
  },
  {
    label: 'PQ coverage',
    value: '62%',
    chip: '+18pt',
    variant: 'up' as const,
    color: '#cee0ba',
    seedArgs: [14, 11, 40, 8, 22] as const,
  },
  {
    label: 'Anchors',
    value: '3',
    chip: '+1',
    variant: 'up' as const,
    color: '#fecda5',
    seedArgs: [14, 5, 1, 1, 2] as const,
  },
]

const EXPOSURE_BARS = [
  { label: 'Ethereum', value: 41, color: '#ee6e57', fade: 'rgba(238, 110, 87, 0.67)' },
  { label: 'Solana', value: 27, color: '#f6ae8e', fade: 'rgba(246, 174, 142, 0.67)' },
  { label: 'Base', value: 14, color: '#8fa3c7', fade: 'rgba(143, 163, 199, 0.67)' },
  { label: 'Cosmos Hub', value: 11, color: '#cee0ba', fade: 'rgba(206, 224, 186, 0.67)' },
  { label: 'Robinhood Chain', value: 7, color: '#fecda5', fade: 'rgba(254, 205, 165, 0.67)' },
] as const

const ANCHOR_ROWS = [
  {
    wallet: 'Ops Multisig (Safe)',
    chain: 'Ethereum',
    algorithm: 'ML-DSA-65',
    commitment: '0x9c4e…a17f',
    status: 'Anchored',
    statusVariant: 'up' as const,
  },
  {
    wallet: 'Treasury Vault',
    chain: 'Solana',
    algorithm: 'ML-DSA-65',
    commitment: '3Fq9…kP2w',
    status: 'Anchored',
    statusVariant: 'up' as const,
  },
  {
    wallet: 'Validator Ops',
    chain: 'Cosmos Hub',
    algorithm: 'ML-DSA-65',
    commitment: '—',
    status: 'Signed proof',
    statusVariant: 'warn' as const,
  },
] as const

const TIMEFRAMES = ['7D', '30D', '90D'] as const

export function ConsolePreview() {
  const uid = useId().replace(/:/g, '')
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]>('30D')
  const [revealed, setRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined' || reduced,
  )

  useEffect(() => {
    if (revealed || !rootRef.current || typeof IntersectionObserver === 'undefined') {
      return
    }
    const element = rootRef.current
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true)
          observer.unobserve(element)
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [revealed])

  const sparkCharts = useMemo(() => {
    return KPI_TILES.map((tile) => {
      const [n, seed, base, amp, trend] = tile.seedArgs
      const values = generateSeries(n, seed, base, amp, trend)
      const points = normalizeSeriesPoints(values, 200, 4, 24)
      return {
        linePath: buildSmoothLinePath(points),
        areaPath: buildSmoothAreaPath(points, 30),
      }
    })
  }, [])

  const areaChart = useMemo(() => {
    const coverage = generateSeries(30, 2, 40, 18, 40)
    const exposure = generateSeries(30, 9, 70, 20, -30)
    const maxVal = Math.max(...coverage, ...exposure) + 10

    const toPoints = (values: number[]) =>
      values.map((v, i) => ({
        x: (i * 600) / 29,
        y: 190 - 12 - (v / maxVal) * 160,
      }))

    const coveragePts = toPoints(coverage)
    const exposurePts = toPoints(exposure)
    const markerPt = coveragePts[22] ?? { x: 455, y: 80 }

    return {
      coverageLine: buildSmoothLinePath(coveragePts),
      coverageArea: buildSmoothAreaPath(coveragePts, 178),
      exposureLine: buildSmoothLinePath(exposurePts),
      exposureArea: buildSmoothAreaPath(exposurePts, 178),
      markerPt,
    }
  }, [])

  const shown = revealed || reduced

  return (
    <div
      id="console"
      ref={rootRef}
      className={[styles.wrap, shown ? styles.revealed : ''].filter(Boolean).join(' ')}
    >
      <div className={styles.topEdge} aria-hidden="true" />

      <div className={styles.topBar}>
        <div className={styles.miniBrand}>
          <OvronMark size={20} />
          <span className={styles.miniBrandText}>Ovron</span>
        </div>

        <span className={styles.breadcrumb}>
          {'Treasury  /  '}
          <span className={styles.breadcrumbActive}>Ops Multisig</span>
        </span>

        <div className={styles.spacer} />

        <div className={styles.search} aria-hidden="true">
          <Icon name="search" className={styles.searchIcon} />
          <span className={styles.searchLabel}>Search addresses</span>
          <span className={styles.kbd}>⌘K</span>
        </div>

        <Chip variant="warn">Preview · sample data</Chip>

        <span className={styles.avatar} aria-hidden="true">
          OV
        </span>
      </div>

      <div className={styles.body}>
        <aside className={styles.sidebar} aria-label="Preview navigation">
          <div className={styles.sideHeading}>WORKSPACE</div>
          {WORKSPACE_ITEMS.map((item) => (
            <div
              key={item.label}
              className={[styles.sideItem, item.active ? styles.sideItemActive : '']
                .filter(Boolean)
                .join(' ')}
            >
              <Icon name={item.icon} className={styles.sideIcon} />
              <span>{item.label}</span>
              {item.count ? <span className={styles.sideCount}>{item.count}</span> : null}
            </div>
          ))}

          <div className={`${styles.sideHeading} ${styles.sideHeadingChains}`}>CHAINS</div>
          {CHAIN_ITEMS.map((item) => (
            <div key={item.label} className={styles.sideItem}>
              <Icon name={item.icon} className={styles.sideIcon} />
              <span>{item.label}</span>
              {item.count ? <span className={styles.sideCount}>{item.count}</span> : null}
            </div>
          ))}
        </aside>

        <div className={styles.main}>
          <div className={styles.mainHeader}>
            <h3 className={styles.mainTitle}>Quantum exposure</h3>
            <Chip variant="up" className={styles.trendChip}>
              ▲ 18pt coverage, 30D
            </Chip>
            <div className={styles.segmented} role="group" aria-label="Timeframe">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  className={[styles.segItem, timeframe === tf ? styles.segItemActive : '']
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setTimeframe(tf)}
                >
                  {tf}
                </button>
              ))}
            </div>
            <Link className={styles.anchorButton} to="/app/anchor">
              + Anchor key
            </Link>
          </div>

          <div className={styles.kpiGrid}>
            {KPI_TILES.map((tile, index) => {
              const chart = sparkCharts[index]
              const gradId = `${uid}-spark-${index}`
              return (
                <div key={tile.label} className={styles.kpiTile}>
                  <span className={styles.kpiLabel}>{tile.label}</span>
                  <div className={styles.kpiRow}>
                    <span className={styles.kpiValue}>{tile.value}</span>
                    <Chip variant={tile.variant}>{tile.chip}</Chip>
                  </div>
                  {chart ? (
                    <svg
                      className={styles.sparkSvg}
                      viewBox="0 0 200 30"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={tile.color} stopOpacity="0.35" />
                          <stop offset="100%" stopColor={tile.color} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        className={styles.drawFade}
                        d={chart.areaPath}
                        fill={`url(#${gradId})`}
                      />
                      <path
                        className={styles.drawLine}
                        d={chart.linePath}
                        fill="none"
                        stroke={tile.color}
                        strokeWidth="1.6"
                        pathLength={1}
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  ) : null}
                </div>
              )
            })}
          </div>

          <div className={styles.chartRow}>
            <div className={styles.pane}>
              <div className={styles.paneHeader}>
                <span className={styles.paneTitle}>Coverage vs exposure</span>
                <div className={styles.legend}>
                  <span className={styles.legendItem}>
                    <span className={styles.legendSwatch} style={{ background: '#f6ae8e' }} />
                    Coverage
                  </span>
                  <span className={styles.legendItem}>
                    <span className={styles.legendSwatch} style={{ background: '#ee6e57' }} />
                    Exposure
                  </span>
                </div>
              </div>

              <div className={styles.areaWrap}>
                <svg className={styles.areaSvg} viewBox="0 0 600 190" aria-hidden="true">
                  <defs>
                    <linearGradient id={`${uid}-cov-grad`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f6ae8e" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#f6ae8e" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id={`${uid}-exp-grad`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ee6e57" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#ee6e57" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {[0, 1, 2, 3, 4].map((i) => {
                    const y = 12 + i * 41.5
                    return (
                      <line
                        key={i}
                        x1="0"
                        y1={y}
                        x2="600"
                        y2={y}
                        stroke="rgba(255, 200, 180, 0.08)"
                        strokeWidth="1"
                      />
                    )
                  })}

                  <path
                    className={styles.drawFade}
                    d={areaChart.exposureArea}
                    fill={`url(#${uid}-exp-grad)`}
                  />
                  <path
                    className={styles.drawFade}
                    d={areaChart.coverageArea}
                    fill={`url(#${uid}-cov-grad)`}
                  />

                  <path
                    className={`${styles.drawLine} ${styles.drawLineDelayed}`}
                    d={areaChart.exposureLine}
                    fill="none"
                    stroke="#ee6e57"
                    strokeWidth="1.6"
                    pathLength={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    className={styles.drawLine}
                    d={areaChart.coverageLine}
                    fill="none"
                    stroke="#f6ae8e"
                    strokeWidth="2"
                    pathLength={1}
                    vectorEffect="non-scaling-stroke"
                  />

                  <g className={styles.drawFade}>
                    <line
                      x1={areaChart.markerPt.x}
                      y1="12"
                      x2={areaChart.markerPt.x}
                      y2="178"
                      stroke="rgba(254, 205, 165, 0.25)"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <circle
                      cx={areaChart.markerPt.x}
                      cy={areaChart.markerPt.y}
                      r="4.5"
                      fill="#161922"
                      stroke="#fecda5"
                      strokeWidth="2"
                    />
                  </g>
                </svg>

                <Glass
                  className={styles.markerTooltip}
                  style={{
                    left: `${(areaChart.markerPt.x / 600) * 100}%`,
                    top: `${(areaChart.markerPt.y / 190) * 100}%`,
                  }}
                >
                  Ops Multisig anchored
                </Glass>
              </div>
            </div>

            <div className={styles.pane}>
              <span className={styles.paneTitle}>Exposure by chain</span>
              <div className={styles.bars}>
                {EXPOSURE_BARS.map((bar) => (
                  <div key={bar.label} className={styles.barRow}>
                    <div className={styles.barLabelRow}>
                      <span>{bar.label}</span>
                      <span className={styles.barValue}>{bar.value}%</span>
                    </div>
                    <div className={styles.barTrack}>
                      <div
                        className={styles.barFill}
                        style={{
                          width: shown ? `${(bar.value / 41) * 100}%` : '0%',
                          background: `linear-gradient(90deg, ${bar.color}, ${bar.fade})`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.table} role="table" aria-label="Recent anchors">
            <div className={`${styles.tableRow} ${styles.tableHeader}`} role="row">
              <span role="columnheader">Wallet</span>
              <span role="columnheader">Chain</span>
              <span role="columnheader">Algorithm</span>
              <span role="columnheader">Commitment</span>
              <span role="columnheader">Status</span>
            </div>
            {ANCHOR_ROWS.map((row) => (
              <div key={row.wallet} className={styles.tableRow} role="row">
                <span className={styles.walletCell} role="cell">
                  {row.wallet}
                </span>
                <span role="cell">{row.chain}</span>
                <span className={styles.monoCell} role="cell">
                  {row.algorithm}
                </span>
                <span className={styles.monoCell} role="cell">
                  {row.commitment}
                </span>
                <span role="cell">
                  <Chip variant={row.statusVariant}>{row.status}</Chip>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EVM_CHAINS } from '../chain/chains'
import {
  inspectContract,
  type ContractInspectionResult,
  type InspectorNode,
} from '../chain/inspector'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { Glass } from '../components/Glass'
import { truncateAddress } from '../lib/format'
import { usePageMeta } from '../lib/usePageMeta'
import styles from './AppPages.module.css'

const NODE_W = 196
const NODE_H = 62
const COL_X = [24, 260, 496, 732] as const

function nodeStroke(kind: InspectorNode['kind']): string {
  if (kind === 'eoa-exposed') return '#ee6e57'
  if (kind === 'eoa-safe') return '#cee0ba'
  return '#f6ae8e'
}

export function Inspect() {
  usePageMeta(
    'Inspector — Ovron',
    'Map EVM contract ownership, proxies, and Safe signers for quantum exposure.',
  )
  const [searchParams] = useSearchParams()
  const initialAddr = searchParams.get('address') ?? ''
  const initialChainKey = searchParams.get('chain') ?? 'ethereum'
  const initialChainId = EVM_CHAINS.find((c) => c.key === initialChainKey)?.id ?? 1

  const [address, setAddress] = useState(initialAddr)
  const [chainId, setChainId] = useState<number>(initialChainId)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ContractInspectionResult | null>(null)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)

  const runInspection = async (addr: string, cid: number) => {
    setError(null)
    setLoading(true)
    setResult(null)
    try {
      const inspected = await inspectContract(addr, cid)
      setResult(inspected)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to inspect contract.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!initialAddr) {
      return
    }
    let active = true
    void Promise.resolve().then(async () => {
      if (!active) return
      await runInspection(initialAddr, initialChainId)
    })
    return () => {
      active = false
    }
  }, [initialAddr, initialChainId])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void runInspection(address.trim(), chainId)
  }

  const layout = useMemo(() => {
    if (!result) {
      return null
    }
    const cols = new Map<number, InspectorNode[]>()
    for (const node of result.nodes) {
      const list = cols.get(node.column) ?? []
      list.push(node)
      cols.set(node.column, list)
    }

    const positions = new Map<string, { x: number; y: number }>()
    let maxRows = 1
    for (const [col, list] of cols.entries()) {
      maxRows = Math.max(maxRows, list.length)
      const x = COL_X[col] ?? COL_X[3]
      list.forEach((node, idx) => {
        positions.set(node.id, { x, y: 24 + idx * 86 })
      })
    }

    const height = Math.max(220, maxRows * 86 + 32)
    return { positions, width: 960, height }
  }, [result])

  const highlightedIds = useMemo(() => {
    if (!hoveredNodeId || !result) {
      return null
    }
    const related = new Set<string>([hoveredNodeId])
    for (const edge of result.edges) {
      if (edge.from === hoveredNodeId || edge.to === hoveredNodeId) {
        related.add(edge.from)
        related.add(edge.to)
      }
    }
    return related
  }, [hoveredNodeId, result])

  const handleExport = () => {
    if (!result) {
      return
    }
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ovron-inspect-${result.address.slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={styles.stack}>
      <Glass className={styles.card}>
        <form className={styles.inputRow} onSubmit={handleSubmit}>
          <input
            className={`${styles.input} ${styles.flex1}`}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste an EVM contract or Safe address (0x…)"
            aria-label="Contract address"
          />
          <select
            className={styles.select}
            value={chainId}
            onChange={(e) => setChainId(Number(e.target.value))}
            aria-label="EVM network"
          >
            {EVM_CHAINS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button type="submit" variant="fill" loading={loading}>
            Inspect
          </Button>
        </form>
        {error ? <p className={styles.errorText}>{error}</p> : null}
      </Glass>

      {result && layout ? (
        <>
          <Glass className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h2 className={styles.cardTitle}>
                  {result.exposedKeys} of {result.totalKeys} keys that control this contract are
                  exposed.
                </h2>
                <p className={styles.muted}>
                  {result.implementation ? `Implementation: ${result.implementation} · ` : ''}
                  {result.accessControl ? 'AccessControl detected' : 'Ownership / proxy scan'}
                </p>
              </div>
              <div className={styles.rowActions}>
                <Chip variant={result.exposedKeys > 0 ? 'down' : 'up'}>
                  {result.exposedKeys > 0 ? 'Exposed control path' : 'No exposed EOAs'}
                </Chip>
                <Button variant="ghost" onClick={handleExport}>
                  Download JSON
                </Button>
              </div>
            </div>
          </Glass>

          <Glass className={styles.graphBox}>
            <svg
              className={styles.graphSvg}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              role="img"
              aria-label="Contract authority graph"
            >
              {result.edges.map((edge) => {
                const fromPos = layout.positions.get(edge.from)
                const toPos = layout.positions.get(edge.to)
                if (!fromPos || !toPos) {
                  return null
                }
                const x1 = fromPos.x + NODE_W
                const y1 = fromPos.y + NODE_H / 2
                const x2 = toPos.x
                const y2 = toPos.y + NODE_H / 2
                const midX = (x1 + x2) / 2
                const isActive =
                  highlightedIds !== null &&
                  (edge.from === hoveredNodeId || edge.to === hoveredNodeId)
                const isDim = highlightedIds !== null && !isActive

                return (
                  <path
                    key={edge.id}
                    d={`M ${x1} ${y1} C ${midX} ${y1} ${midX} ${y2} ${x2} ${y2}`}
                    className={[
                      styles.graphEdge,
                      isActive ? styles.graphEdgeActive : '',
                      isDim ? styles.graphEdgeDim : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                )
              })}

              {result.nodes.map((node) => {
                const pos = layout.positions.get(node.id)
                if (!pos) {
                  return null
                }
                const dim = highlightedIds !== null && !highlightedIds.has(node.id)
                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    opacity={dim ? 0.35 : 1}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => setHoveredNodeId((prev) => (prev === node.id ? null : node.id))}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={12}
                      fill="rgba(25, 28, 38, 0.9)"
                      stroke={nodeStroke(node.kind)}
                      strokeWidth={1.5}
                    />
                    <text
                      x={12}
                      y={22}
                      fill="#fff4ee"
                      fontSize="12"
                      fontFamily="Geist Mono Variable, monospace"
                    >
                      {truncateAddress(node.address, 6, 4, '…')}
                    </text>
                    <text
                      x={12}
                      y={42}
                      fill="rgba(255, 226, 212, 0.7)"
                      fontSize="11"
                      fontFamily="Geist Variable, sans-serif"
                    >
                      {node.label}
                      {node.threshold ? ` (${node.threshold})` : ''}
                    </text>
                  </g>
                )
              })}
            </svg>
          </Glass>
        </>
      ) : null}
    </div>
  )
}

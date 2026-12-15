import { useEffect, useRef } from 'react'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { log } from '../lib/log'
import { smoothstep } from '../lib/math'
import { subscribeReducedMotion } from '../lib/motion'
import type { EmberField } from './emberField'
import { drawNightField } from './nightField'
import { acquirePointer } from './pointer'
import { useSceneStore } from './sceneStore'
import type { StarRig, StarRigMode } from './starRig'
import styles from './SceneStack.module.css'

export interface SceneStackProps {
  mode?: StarRigMode
}

function SceneStackCanvas({ mode = 'landing' }: SceneStackProps) {
  const emberLayerRef = useRef<HTMLDivElement>(null)
  const deepLayerRef = useRef<HTMLDivElement>(null)
  const nightLayerRef = useRef<HTMLDivElement>(null)
  const nightCanvasRef = useRef<HTMLCanvasElement>(null)
  const starLayerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return
    }

    const emberLayer = emberLayerRef.current
    const deepLayer = deepLayerRef.current
    const nightLayer = nightLayerRef.current
    const nightCanvas = nightCanvasRef.current
    const starLayer = starLayerRef.current
    if (!emberLayer || !starLayer) {
      return
    }
    if (mode === 'landing' && (!deepLayer || !nightLayer)) {
      return
    }

    const releasePointer = acquirePointer()
    const setNavScrolled = useSceneStore.getState().setNavScrolled

    let cancelled = false
    let emberCanvas: HTMLCanvasElement | null = null
    let emberField: EmberField | null = null
    let starCanvas: HTMLCanvasElement | null = null
    let starRig: StarRig | null = null

    let resizeFrame = 0
    let scrollFrame = 0
    let endTop = document.documentElement.scrollHeight

    const measureEndTop = () => {
      const endEl = document.getElementById('end')
      endTop = endEl
        ? endEl.getBoundingClientRect().top + window.scrollY
        : document.documentElement.scrollHeight
    }

    const syncCrossfade = () => {
      if (mode !== 'landing') {
        emberLayer.style.opacity = '1'
        emberLayer.style.transform = 'none'
        if (deepLayer) deepLayer.style.opacity = '0'
        if (nightLayer) nightLayer.style.opacity = '0'
        setNavScrolled(false)
        return
      }

      const h = window.innerHeight || 1
      const y = window.scrollY
      const toDeep = smoothstep(0.15 * h, 1.05 * h, y)
      const nightEnd = endTop - 0.1 * h
      const toNight = endTop > 0 && nightEnd > 0 ? smoothstep(endTop - 1.1 * h, nightEnd, y) : 0

      emberLayer.style.opacity = String(1 - toDeep)
      emberLayer.style.transform = `scale(${1 + 0.08 * toDeep}) translateY(${-0.06 * y}px)`
      if (deepLayer) deepLayer.style.opacity = String(toDeep * (1 - toNight))
      if (nightLayer) nightLayer.style.opacity = String(toNight)

      setNavScrolled(y > 0.5 * h)

      if (emberField) {
        if (!document.hidden && toDeep < 0.999) {
          emberField.start()
        } else {
          emberField.stop()
        }
      }
    }

    const handleResize = () => {
      if (resizeFrame !== 0) {
        return
      }
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0
        if (nightCanvas && mode === 'landing') {
          drawNightField(nightCanvas, window.innerWidth, window.innerHeight)
        }
        emberField?.resize()
        starRig?.resize()
        measureEndTop()
        syncCrossfade()
      })
    }

    const handleScroll = () => {
      if (scrollFrame !== 0) {
        return
      }
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0
        syncCrossfade()
      })
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        emberField?.stop()
        starRig?.stop()
      } else {
        starRig?.start()
        syncCrossfade()
      }
    }

    if (nightCanvas && mode === 'landing') {
      drawNightField(nightCanvas, window.innerWidth, window.innerHeight)
    }

    measureEndTop()
    syncCrossfade()

    const unsubReduced = subscribeReducedMotion(() => {
      syncCrossfade()
    })

    window.addEventListener('resize', handleResize, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    document.addEventListener('visibilitychange', handleVisibilityChange)

    let resizeObserver: ResizeObserver | null = null
    if (mode === 'landing' && typeof ResizeObserver !== 'undefined') {
      const mainElement = document.querySelector('main')
      if (mainElement) {
        resizeObserver = new ResizeObserver(() => {
          handleResize()
        })
        resizeObserver.observe(mainElement)
      }
    }

    void Promise.all([
      mode === 'landing' ? import('./emberField') : Promise.resolve(null),
      import('./starRig'),
    ])
      .then(([emberMod, starMod]) => {
        if (cancelled) {
          return
        }
        try {
          if (emberMod && mode === 'landing') {
            emberCanvas = document.createElement('canvas')
            emberCanvas.id = 'emberfx'
            emberCanvas.className = styles.emberCanvas ?? ''
            emberLayer.appendChild(emberCanvas)
            emberField = new emberMod.EmberField(emberCanvas, () => {
              emberCanvas?.classList.add(styles.emberCanvasReady ?? '')
            })
          }

          starCanvas = document.createElement('canvas')
          starCanvas.className = styles.starCanvas ?? ''
          starLayer.appendChild(starCanvas)
          starRig = new starMod.StarRig(starCanvas, mode)

          if (!document.hidden) {
            starRig.start()
          }
          syncCrossfade()
        } catch (error) {
          log.warn('Scene initialization fell back to CSS background', error)
          emberField?.dispose()
          emberField = null
          emberCanvas?.remove()
          emberCanvas = null
          starRig?.dispose()
          starRig = null
          starCanvas?.remove()
          starCanvas = null
        }
      })
      .catch((error: unknown) => {
        log.warn('Scene module load fell back to CSS background', error)
      })

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (cancelled) {
          return
        }
        measureEndTop()
        starRig?.refreshPoses()
        syncCrossfade()
      })
    }

    return () => {
      cancelled = true
      unsubReduced()
      if (resizeFrame !== 0) {
        window.cancelAnimationFrame(resizeFrame)
      }
      if (scrollFrame !== 0) {
        window.cancelAnimationFrame(scrollFrame)
      }
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      resizeObserver?.disconnect()

      emberField?.dispose()
      emberCanvas?.remove()
      starRig?.dispose()
      starCanvas?.remove()
      releasePointer()
      setNavScrolled(false)
    }
  }, [mode])

  return (
    <div className={styles.stack} aria-hidden="true">
      <div ref={emberLayerRef} className={`${styles.layer} ${styles.emberLayer}`} />
      {mode === 'landing' ? (
        <>
          <div ref={deepLayerRef} className={`${styles.layer} ${styles.deepLayer}`} />
          <div ref={nightLayerRef} className={`${styles.layer} ${styles.nightLayer}`}>
            <canvas ref={nightCanvasRef} className={styles.nightCanvas} />
          </div>
        </>
      ) : null}
      <div ref={starLayerRef} className={styles.starLayer} />
    </div>
  )
}

export function SceneStack(props: SceneStackProps) {
  return (
    <ErrorBoundary silent>
      <SceneStackCanvas {...props} />
    </ErrorBoundary>
  )
}

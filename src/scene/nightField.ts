const STAR_SEED = 0x51a7f00d

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function drawNightField(
  canvas: HTMLCanvasElement,
  viewportWidth: number,
  viewportHeight: number,
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.max(1, viewportWidth)
  const height = Math.max(1, viewportHeight)

  canvas.width = Math.max(1, Math.round(width * dpr))
  canvas.height = Math.max(1, Math.round(height * dpr))

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const count = Math.max(1, Math.round((width * height) / 2600))
  const rand = createSeededRandom(STAR_SEED)

  for (let i = 0; i < count; i += 1) {
    const x = rand() * width
    const y = rand() * height
    const radius = 0.4 + rand() * 0.9
    const alpha = 0.25 + rand() * 0.65
    const tintRoll = rand()

    let color = '#fff4ee'
    if (tintRoll < 0.08) {
      color = '#cee0ba'
    } else if (tintRoll < 0.14) {
      color = '#f6ae8e'
    }

    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
}

import { log } from '../lib/log'
import { isLowPowerDevice, prefersReducedMotion, subscribeReducedMotion } from '../lib/motion'
import { pointerState } from './pointer'

const QUAD_VERTICES = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1])

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

function buildFieldFragmentShader(octaves: number): string {
  return `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
uniform float uTime;
uniform float uAspect;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < ${octaves}; i++) {
    value += amp * noise(p);
    p = rot * p * 2.02;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 1.6;
  float t = uTime * 0.035;
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(p + 3.0 * q + vec2(1.7, 9.2) + 1.3 * t),
    fbm(p + 3.0 * q + vec2(8.3, 2.8) - t)
  );
  float f = fbm(p + 2.6 * r);
  float light = smoothstep(1.15, 0.05, distance(vUv, vec2(0.68, 0.46)));

  vec3 col = mix(vec3(0.078, 0.086, 0.122), vec3(0.153, 0.180, 0.231), f);
  col = mix(col, vec3(0.933, 0.431, 0.341), smoothstep(0.55, 0.95, f) * (0.35 + 0.65 * light));
  col = mix(col, vec3(0.965, 0.682, 0.557), smoothstep(0.78, 1.05, f) * 0.8 * light);

  float filament = pow(1.0 - abs(sin(f * 18.0 + r.x * 6.0)), 14.0);
  col += vec3(0.996, 0.804, 0.647) * filament * 0.18 * light;

  vec2 grid = vec2(70.0, 70.0 / max(uAspect, 0.1));
  vec2 g = vUv * grid;
  vec2 cell = floor(g);
  vec2 fCell = fract(g);
  float hasSpark = step(0.97, hash21(cell));
  vec2 sparkPos = vec2(hash21(cell + 17.3), hash21(cell + 43.7)) * 0.7 + 0.15;
  float phase = hash21(cell + 91.1);
  float sparkDist = length(fCell - sparkPos);
  float brightness =
    hasSpark *
    smoothstep(0.035, 0.0, sparkDist) *
    (0.5 + 0.5 * sin(uTime * (0.6 + 1.4 * phase) + phase * 6.2831853));
  col += vec3(0.808, 0.878, 0.729) * brightness * 0.55;

  float vig = smoothstep(0.45, 1.1, length((vUv - 0.5) * vec2(uAspect * 0.9, 1.0)));
  col = mix(col, vec3(0.031, 0.035, 0.051), vig);

  gl_FragColor = vec4(col, 1.0);
}
`
}

const LENS_FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
uniform sampler2D uTex;
uniform float uTime;
uniform vec2 uMouse;
uniform float uPresence;
uniform vec2 uTilt;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  float dist = distance(vUv, uMouse);
  float ripple = sin(dist * 20.0 - uTime * 5.0) * 0.006;
  float strength = smoothstep(0.2, 0.0, dist) * uPresence;
  vec2 offset = normalize(vUv - uMouse + 1e-5) * ripple * strength;
  vec2 base = (vUv - 0.5) * 0.975 + 0.5 + uTilt;
  float rC = texture2D(uTex, base + offset + vec2(0.005, 0.0) * strength).r;
  float gC = texture2D(uTex, base + offset).g;
  float bC = texture2D(uTex, base + offset - vec2(0.005, 0.0) * strength).b;
  float grain = (hash(vUv * vec2(1920.0, 1080.0) + fract(uTime)) - 0.5) * 0.035;
  gl_FragColor = vec4(vec3(rC, gC, bC) + grain, 1.0);
}
`

interface GlResources {
  gl: WebGLRenderingContext
  quadBuffer: WebGLBuffer
  fieldProgram: WebGLProgram
  lensProgram: WebGLProgram
  fieldTex: WebGLTexture
  fieldFbo: WebGLFramebuffer
  fieldPosLoc: number
  lensPosLoc: number
  uFieldTime: WebGLUniformLocation | null
  uFieldAspect: WebGLUniformLocation | null
  uLensTex: WebGLUniformLocation | null
  uLensTime: WebGLUniformLocation | null
  uLensMouse: WebGLUniformLocation | null
  uLensPresence: WebGLUniformLocation | null
  uLensTilt: WebGLUniformLocation | null
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) {
    return null
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    log.warn('Ember shader compile failed', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(
  gl: WebGLRenderingContext,
  vertexSrc: string,
  fragmentSrc: string,
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSrc)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }

  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    log.warn('Ember shader link failed', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }

  return program
}

export class EmberField {
  private readonly canvas: HTMLCanvasElement
  private readonly onFirstFrame?: () => void
  private res: GlResources | null = null
  private frameId = 0
  private running = false
  private disposed = false
  private loggedFailure = false
  private firstFrameSent = false
  private lastTickMs = 0
  private elapsed = 0
  private width = 1
  private height = 1
  private fboWidth = 1
  private fboHeight = 1
  private mouseU = 0.5
  private mouseV = 0.5
  private presence = 0
  private tiltX = 0
  private tiltY = 0

  private readonly unsubReduced: () => void

  constructor(canvas: HTMLCanvasElement, onFirstFrame?: () => void) {
    this.canvas = canvas
    this.onFirstFrame = onFirstFrame
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored)
    this.unsubReduced = subscribeReducedMotion((reduced) => {
      if (reduced) {
        this.stop()
        this.elapsed = 0
        this.presence = 0
        this.tiltX = 0
        this.tiltY = 0
        this.renderFrame(0)
      }
    })
    this.initGl()
    this.resize()
  }

  private warnOnce(message: string): void {
    if (this.loggedFailure) {
      return
    }
    this.loggedFailure = true
    log.warn(message)
  }

  private initGl(): boolean {
    const gl = this.canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
    })
    if (!gl) {
      this.warnOnce('WebGL 1 unavailable for ember field; keeping CSS fallback')
      return false
    }

    const octaves = isLowPowerDevice() ? 4 : 5
    const fieldProgram = createProgram(gl, VERTEX_SHADER, buildFieldFragmentShader(octaves))
    const lensProgram = createProgram(gl, VERTEX_SHADER, LENS_FRAGMENT_SHADER)
    const quadBuffer = gl.createBuffer()
    const fieldTex = gl.createTexture()
    const fieldFbo = gl.createFramebuffer()

    if (!fieldProgram || !lensProgram || !quadBuffer || !fieldTex || !fieldFbo) {
      if (fieldProgram) gl.deleteProgram(fieldProgram)
      if (lensProgram) gl.deleteProgram(lensProgram)
      if (quadBuffer) gl.deleteBuffer(quadBuffer)
      if (fieldTex) gl.deleteTexture(fieldTex)
      if (fieldFbo) gl.deleteFramebuffer(fieldFbo)
      this.warnOnce('Failed to initialize ember field WebGL resources; keeping CSS fallback')
      return false
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, QUAD_VERTICES, gl.STATIC_DRAW)

    gl.bindTexture(gl.TEXTURE_2D, fieldTex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    this.res = {
      gl,
      quadBuffer,
      fieldProgram,
      lensProgram,
      fieldTex,
      fieldFbo,
      fieldPosLoc: gl.getAttribLocation(fieldProgram, 'aPosition'),
      lensPosLoc: gl.getAttribLocation(lensProgram, 'aPosition'),
      uFieldTime: gl.getUniformLocation(fieldProgram, 'uTime'),
      uFieldAspect: gl.getUniformLocation(fieldProgram, 'uAspect'),
      uLensTex: gl.getUniformLocation(lensProgram, 'uTex'),
      uLensTime: gl.getUniformLocation(lensProgram, 'uTime'),
      uLensMouse: gl.getUniformLocation(lensProgram, 'uMouse'),
      uLensPresence: gl.getUniformLocation(lensProgram, 'uPresence'),
      uLensTilt: gl.getUniformLocation(lensProgram, 'uTilt'),
    }

    return true
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault()
    this.stop()
  }

  private readonly handleContextRestored = (): void => {
    if (this.disposed) {
      return
    }
    this.releaseGlResources(false)
    if (this.initGl()) {
      this.resize()
      this.renderFrame(0)
      if (this.running) {
        this.scheduleNext()
      }
    }
  }

  resize(): void {
    const viewW = this.canvas.clientWidth || window.innerWidth || 1
    const viewH = this.canvas.clientHeight || window.innerHeight || 1
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    this.width = Math.max(1, Math.round(viewW * dpr))
    this.height = Math.max(1, Math.round(viewH * dpr))
    this.fboWidth = Math.max(1, Math.floor(this.width / 2))
    this.fboHeight = Math.max(1, Math.floor(this.height / 2))

    this.canvas.width = this.width
    this.canvas.height = this.height

    if (!this.res || this.res.gl.isContextLost()) {
      return
    }

    const { gl, fieldTex, fieldFbo } = this.res
    gl.bindTexture(gl.TEXTURE_2D, fieldTex)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      this.fboWidth,
      this.fboHeight,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  start(): void {
    if (this.disposed || !this.res) {
      return
    }
    if (prefersReducedMotion()) {
      this.presence = 0
      this.tiltX = 0
      this.tiltY = 0
      this.renderFrame(0)
      return
    }
    if (this.running) {
      return
    }
    this.running = true
    this.lastTickMs = performance.now()
    this.scheduleNext()
  }

  stop(): void {
    this.running = false
    if (this.frameId !== 0) {
      window.cancelAnimationFrame(this.frameId)
      this.frameId = 0
    }
  }

  private scheduleNext(): void {
    if (!this.running || this.disposed || this.frameId !== 0) {
      return
    }
    this.frameId = window.requestAnimationFrame(this.tick)
  }

  private readonly tick = (now: number): void => {
    this.frameId = 0
    if (!this.running || this.disposed) {
      return
    }
    const rawDt = (now - this.lastTickMs) * 0.001
    this.lastTickMs = now
    const dt = Math.min(Math.max(rawDt, 0), 0.05)

    this.renderFrame(dt)
    this.scheduleNext()
  }

  private renderFrame(dt: number): void {
    const res = this.res
    if (!res || res.gl.isContextLost()) {
      return
    }

    this.elapsed += dt

    if (pointerState.inside) {
      this.mouseU = pointerState.u
      this.mouseV = pointerState.v
    }

    const presenceTarget = pointerState.inside ? 1 : 0
    const presenceK = 1 - Math.exp(-6 * dt)
    this.presence += (presenceTarget - this.presence) * presenceK

    const tiltTargetX = pointerState.inside ? pointerState.tx : 0
    const tiltTargetY = pointerState.inside ? pointerState.ty : 0
    const tiltK = 1 - Math.exp(-dt / 0.1)
    this.tiltX += (tiltTargetX - this.tiltX) * tiltK
    this.tiltY += (tiltTargetY - this.tiltY) * tiltK

    const { gl } = res
    const aspect = this.width / this.height

    gl.bindBuffer(gl.ARRAY_BUFFER, res.quadBuffer)

    // Pass A: procedural ember field to half-res framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, res.fieldFbo)
    gl.viewport(0, 0, this.fboWidth, this.fboHeight)
    gl.useProgram(res.fieldProgram)
    gl.enableVertexAttribArray(res.fieldPosLoc)
    gl.vertexAttribPointer(res.fieldPosLoc, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(res.uFieldTime, this.elapsed)
    gl.uniform1f(res.uFieldAspect, aspect)
    gl.drawArrays(gl.TRIANGLES, 0, 6)

    // Pass B: hover ripple lens + chromatic fringe + grain to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.width, this.height)
    gl.useProgram(res.lensProgram)
    gl.enableVertexAttribArray(res.lensPosLoc)
    gl.vertexAttribPointer(res.lensPosLoc, 2, gl.FLOAT, false, 0, 0)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, res.fieldTex)
    gl.uniform1i(res.uLensTex, 0)
    gl.uniform1f(res.uLensTime, this.elapsed)
    gl.uniform2f(res.uLensMouse, this.mouseU, this.mouseV)
    gl.uniform1f(res.uLensPresence, this.presence)
    gl.uniform2f(res.uLensTilt, this.tiltX * 0.009, this.tiltY * 0.009)
    gl.drawArrays(gl.TRIANGLES, 0, 6)

    if (!this.firstFrameSent) {
      this.firstFrameSent = true
      this.onFirstFrame?.()
    }
  }

  private releaseGlResources(loseContext: boolean): void {
    const res = this.res
    if (!res) {
      return
    }
    this.res = null
    const { gl } = res
    if (!gl.isContextLost()) {
      gl.deleteBuffer(res.quadBuffer)
      gl.deleteTexture(res.fieldTex)
      gl.deleteFramebuffer(res.fieldFbo)
      gl.deleteProgram(res.fieldProgram)
      gl.deleteProgram(res.lensProgram)
      if (loseContext) {
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
  }

  dispose(): void {
    if (this.disposed) {
      return
    }
    this.disposed = true
    this.stop()
    this.unsubReduced()
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored)
    this.releaseGlResources(true)
  }
}

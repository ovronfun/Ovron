import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { log } from '../lib/log'
import { isLowPowerDevice, prefersReducedMotion, subscribeReducedMotion } from '../lib/motion'
import { pointerState } from './pointer'
import {
  getAppStaticPose,
  measurePoseKeyframes,
  samplePoseAtScroll,
  type PoseKeyframe,
  type StarPose,
} from './poses'
import { ScrollTracker } from './scrollState'

export type StarRigMode = 'landing' | 'app'

function toStarCoord(x: number, y: number): [number, number] {
  return [(x - 50) / 46, -(y - 50) / 46]
}

function createStarHalfGeometry(side: 'left' | 'right'): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const topOuter = toStarCoord(50, 4)
  const bottomOuter = toStarCoord(50, 96)
  const topInner = toStarCoord(50, 28)
  const bottomInner = toStarCoord(50, 72)

  if (side === 'right') {
    const upperWaist = toStarCoord(66.8, 33.6)
    const rightOuter = toStarCoord(95, 50)
    const lowerWaist = toStarCoord(66.8, 66.4)
    const qLower = toStarCoord(51.5, 51.5)
    const rightInner = toStarCoord(72, 50)
    const qUpper = toStarCoord(51.5, 48.5)

    shape.moveTo(topOuter[0], topOuter[1])
    shape.lineTo(upperWaist[0], upperWaist[1])
    shape.lineTo(rightOuter[0], rightOuter[1])
    shape.lineTo(lowerWaist[0], lowerWaist[1])
    shape.lineTo(bottomOuter[0], bottomOuter[1])
    shape.lineTo(bottomInner[0], bottomInner[1])
    shape.quadraticCurveTo(qLower[0], qLower[1], rightInner[0], rightInner[1])
    shape.quadraticCurveTo(qUpper[0], qUpper[1], topInner[0], topInner[1])
    shape.lineTo(topOuter[0], topOuter[1])
  } else {
    const qUpper = toStarCoord(48.5, 48.5)
    const leftInner = toStarCoord(28, 50)
    const qLower = toStarCoord(48.5, 51.5)
    const lowerWaist = toStarCoord(33.2, 66.4)
    const leftOuter = toStarCoord(5, 50)
    const upperWaist = toStarCoord(33.2, 33.6)

    shape.moveTo(topOuter[0], topOuter[1])
    shape.lineTo(topInner[0], topInner[1])
    shape.quadraticCurveTo(qUpper[0], qUpper[1], leftInner[0], leftInner[1])
    shape.quadraticCurveTo(qLower[0], qLower[1], bottomInner[0], bottomInner[1])
    shape.lineTo(bottomOuter[0], bottomOuter[1])
    shape.lineTo(lowerWaist[0], lowerWaist[1])
    shape.lineTo(leftOuter[0], leftOuter[1])
    shape.lineTo(upperWaist[0], upperWaist[1])
    shape.lineTo(topOuter[0], topOuter[1])
  }

  const depth = 0.16
  const curveSegments = isLowPowerDevice() ? 16 : 24
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.035,
    bevelSegments: 6,
    curveSegments,
  })
  geometry.translate(0, 0, -depth * 0.5)
  geometry.computeVertexNormals()
  return geometry
}

function createStarMaterial(
  base: THREE.MeshPhysicalMaterial,
  side: 'left' | 'right',
  timeUniform: { value: number },
): THREE.MeshPhysicalMaterial {
  const mat = side === 'left' ? base : base.clone()
  const isRight = side === 'right'
  const colUpperLeft = new THREE.Color('#e05f4f')
  const colLowerLeft = new THREE.Color('#ee6e57')
  const colRight = new THREE.Color('#f6ae8e')

  mat.customProgramCacheKey = () => `ovron-star-${side}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform
    shader.uniforms.uColUpperLeft = { value: colUpperLeft }
    shader.uniforms.uColLowerLeft = { value: colLowerLeft }
    shader.uniforms.uColRight = { value: colRight }

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vModelPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvModelPos = transformed;')

    const regionColorExpr = isRight
      ? 'uColRight'
      : 'vModelPos.y > 0.0 ? uColUpperLeft : uColLowerLeft'

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vModelPos;
uniform float uTime;
uniform vec3 uColUpperLeft;
uniform vec3 uColLowerLeft;
uniform vec3 uColRight;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec3 ovronRegionColor = ${regionColorExpr};
diffuseColor.rgb = ovronRegionColor;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance = ovronRegionColor * 0.32;
float band = smoothstep(0.08, 0.0, abs(dot(vModelPos.xy, normalize(vec2(1.0, 0.6))) - (mod(uTime * 0.35, 3.0) - 1.5)));
totalEmissiveRadiance += vec3(0.996, 0.804, 0.647) * band * 0.35;`,
      )
  }

  return mat
}

interface RigResources {
  renderer: THREE.WebGLRenderer
  pmrem: THREE.PMREMGenerator
  envTarget: THREE.WebGLRenderTarget
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  rig: THREE.Group
  body: THREE.Group
  spinner: THREE.Group
  leftHalf: THREE.Mesh
  rightHalf: THREE.Mesh
  mintDot: THREE.Mesh
  leftGeo: THREE.BufferGeometry
  rightGeo: THREE.BufferGeometry
  dotGeo: THREE.BufferGeometry
  leftMat: THREE.MeshPhysicalMaterial
  rightMat: THREE.MeshPhysicalMaterial
  dotMat: THREE.MeshStandardMaterial
}

export class StarRig {
  private readonly canvas: HTMLCanvasElement
  private readonly mode: StarRigMode
  private readonly scrollTracker = new ScrollTracker()
  private readonly timeUniform = { value: 0 }
  private resources: RigResources | null = null
  private keyframes: PoseKeyframe[] = []
  private currentPose: StarPose
  private frameId = 0
  private running = false
  private disposed = false
  private lastTickMs = 0
  private elapsed = 0
  private separation = 0.012
  private frustumWidth = 5
  private frustumHeight = 5
  private reducedScrollFrame = 0
  private readonly unsubReduced: () => void

  constructor(canvas: HTMLCanvasElement, mode: StarRigMode = 'landing') {
    this.canvas = canvas
    this.mode = mode
    this.currentPose =
      mode === 'app'
        ? getAppStaticPose(typeof window !== 'undefined' ? window.innerWidth : 1440)
        : { x: 0.42, y: 0.08, s: 0.62, yaw: -0.35, pitch: 0.18, roll: 0 }

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored)
    window.addEventListener('scroll', this.handleReducedScroll, { passive: true })

    this.unsubReduced = subscribeReducedMotion((reduced) => {
      if (this.disposed) {
        return
      }
      if (reduced) {
        this.stop()
        this.applyFrame(0)
      } else if (!document.hidden) {
        this.start()
      }
    })

    this.initThree()
    this.resize()
    if (this.mode === 'landing') {
      this.refreshPoses()
      this.currentPose = { ...samplePoseAtScroll(this.keyframes, window.scrollY) }
    }
    this.applyFrame(0)
  }

  private readonly handleReducedScroll = (): void => {
    if (this.disposed || !prefersReducedMotion() || this.mode !== 'landing') {
      return
    }
    if (this.reducedScrollFrame !== 0) {
      return
    }
    this.reducedScrollFrame = window.requestAnimationFrame(() => {
      this.reducedScrollFrame = 0
      this.applyFrame(0)
    })
  }

  private initThree(): void {
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch (error) {
      log.warn('Three.js WebGLRenderer failed to initialize', error)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.95

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envTarget = pmrem.fromScene(roomEnv, 0.04)
    roomEnv.dispose()
    scene.environment = envTarget.texture

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
    camera.position.set(0, 0, 10)
    camera.lookAt(0, 0, 0)

    const hemiLight = new THREE.HemisphereLight(0xfecda5, 0x272e3b, 0.6)
    const keyLight = new THREE.DirectionalLight(0xfff0e6, 1.5)
    keyLight.position.set(3, 5, 6)
    const rimLight = new THREE.DirectionalLight(0xee6e57, 2.6)
    rimLight.position.set(-5, -1, -4)
    scene.add(hemiLight, keyLight, rimLight)

    const baseMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      iridescence: 0.6,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [220, 640],
      sheen: 0.3,
      sheenColor: new THREE.Color(0xfecda5),
      envMapIntensity: 0.9,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
    })

    const leftMat = createStarMaterial(baseMat, 'left', this.timeUniform)
    const rightMat = createStarMaterial(baseMat, 'right', this.timeUniform)

    const leftGeo = createStarHalfGeometry('left')
    const rightGeo = createStarHalfGeometry('right')
    const leftHalf = new THREE.Mesh(leftGeo, leftMat)
    const rightHalf = new THREE.Mesh(rightGeo, rightMat)
    leftHalf.position.x = -this.separation
    rightHalf.position.x = this.separation

    const dotGeo = new THREE.SphereGeometry(0.065, 32, 32)
    const dotMat = new THREE.MeshStandardMaterial({
      color: 0xcee0ba,
      emissive: 0xcee0ba,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    })
    const mintDot = new THREE.Mesh(dotGeo, dotMat)
    mintDot.position.set(0.587, 0.598, 0.1)

    const mintLight = new THREE.PointLight(0xcee0ba, 0.6, 4)
    mintLight.position.set(0.587, 0.598, 0.25)

    const spinner = new THREE.Group()
    spinner.add(leftHalf, rightHalf, mintDot, mintLight)

    const body = new THREE.Group()
    body.add(spinner)

    const rig = new THREE.Group()
    rig.rotation.order = 'YXZ'
    rig.add(body)
    scene.add(rig)

    this.resources = {
      renderer,
      pmrem,
      envTarget,
      scene,
      camera,
      rig,
      body,
      spinner,
      leftHalf,
      rightHalf,
      mintDot,
      leftGeo,
      rightGeo,
      dotGeo,
      leftMat,
      rightMat,
      dotMat,
    }
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault()
    this.stop()
  }

  private readonly handleContextRestored = (): void => {
    if (this.disposed) {
      return
    }
    this.releaseResources(false)
    this.initThree()
    this.resize()
    if (this.mode === 'landing') {
      this.refreshPoses()
    }
    this.applyFrame(0)
    if (this.running) {
      this.scheduleNext()
    }
  }

  refreshPoses(): void {
    if (this.mode !== 'landing' || typeof window === 'undefined') {
      return
    }
    this.keyframes = measurePoseKeyframes(window.innerWidth, window.innerHeight)
    if (prefersReducedMotion()) {
      this.applyFrame(0)
    }
  }

  resize(): void {
    const res = this.resources
    if (!res) {
      return
    }
    const width = window.innerWidth || 1
    const height = window.innerHeight || 1
    const aspect = width / height

    res.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    res.renderer.setSize(width, height, false)

    res.camera.aspect = aspect
    res.camera.updateProjectionMatrix()

    this.frustumHeight = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 10
    this.frustumWidth = this.frustumHeight * aspect

    if (this.mode === 'landing') {
      this.refreshPoses()
    } else {
      this.currentPose = getAppStaticPose(width)
      this.applyFrame(0)
    }
  }

  start(): void {
    if (this.disposed || !this.resources) {
      return
    }
    if (prefersReducedMotion()) {
      this.applyFrame(0)
      return
    }
    if (this.running) {
      return
    }
    this.running = true
    this.scrollTracker.reset()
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

    this.applyFrame(dt)
    this.scheduleNext()
  }

  private applyFrame(dt: number): void {
    const res = this.resources
    if (!res || res.renderer.getContext().isContextLost()) {
      return
    }

    const reduced = prefersReducedMotion()
    if (!reduced) {
      this.elapsed += dt
    }
    const t = this.elapsed
    this.timeUniform.value = t

    const metrics =
      this.mode === 'landing' && !reduced
        ? this.scrollTracker.update(dt)
        : { y: window.scrollY, vel: 0, speedUp: 0 }

    const targetPose =
      this.mode === 'landing'
        ? samplePoseAtScroll(this.keyframes, metrics.y)
        : getAppStaticPose(window.innerWidth)

    if (dt === 0 || reduced) {
      this.currentPose = { ...targetPose }
    } else {
      const poseK = 1 - Math.exp(-3.2 * dt)
      this.currentPose.x += (targetPose.x - this.currentPose.x) * poseK
      this.currentPose.y += (targetPose.y - this.currentPose.y) * poseK
      this.currentPose.s += (targetPose.s - this.currentPose.s) * poseK
      this.currentPose.yaw += (targetPose.yaw - this.currentPose.yaw) * poseK
      this.currentPose.pitch += (targetPose.pitch - this.currentPose.pitch) * poseK
      this.currentPose.roll += (targetPose.roll - this.currentPose.roll) * poseK
    }

    if (this.mode === 'landing' && !reduced) {
      res.spinner.rotation.z += dt * (0.12 + 1.1 * metrics.speedUp)

      const targetSep = 0.012 + 0.045 * metrics.speedUp
      const sepK = 1 - Math.exp(-5 * dt)
      this.separation += (targetSep - this.separation) * sepK
      res.leftHalf.position.x = -this.separation
      res.rightHalf.position.x = this.separation
    } else {
      res.leftHalf.position.x = -0.012
      res.rightHalf.position.x = 0.012
    }

    if (!reduced) {
      const driftAngle = (t / 6) * Math.PI * 2
      res.mintDot.position.set(
        0.587 + Math.cos(driftAngle) * 0.02,
        0.598 + Math.sin(driftAngle) * 0.02,
        0.1,
      )
      const pulse = 1 + 0.15 * (0.5 + 0.5 * Math.sin((t / 2.4) * Math.PI * 2))
      res.mintDot.scale.setScalar(pulse)
    }

    const bob = !reduced && this.mode === 'landing' ? Math.sin(0.9 * t) * 0.018 : 0
    const wobbleRoll = !reduced && this.mode === 'landing' ? Math.sin(0.7 * t) * 0.04 : 0
    const wobbleYaw = !reduced && this.mode === 'landing' ? Math.sin(0.5 * t) * 0.06 : 0

    res.rig.position.set(
      this.currentPose.x * (this.frustumWidth * 0.5),
      (this.currentPose.y + bob) * (this.frustumHeight * 0.5),
      0,
    )
    res.rig.rotation.set(
      this.currentPose.pitch,
      this.currentPose.yaw + wobbleYaw,
      this.currentPose.roll + wobbleRoll,
    )
    res.body.scale.setScalar((this.currentPose.s * this.frustumHeight) / 2)

    if (this.mode === 'landing' && !reduced) {
      const tiltTargetY = pointerState.inside ? -pointerState.tx * 0.01745 : 0
      const tiltTargetX = pointerState.inside ? pointerState.ty * 0.01745 : 0
      const tiltK = dt > 0 ? 1 - Math.exp(-dt / 0.1) : 1
      res.camera.rotation.y += (tiltTargetY - res.camera.rotation.y) * tiltK
      res.camera.rotation.x += (tiltTargetX - res.camera.rotation.x) * tiltK
    } else {
      res.camera.rotation.set(0, 0, 0)
    }

    res.renderer.render(res.scene, res.camera)
  }

  private releaseResources(forceContextLoss: boolean): void {
    const res = this.resources
    if (!res) {
      return
    }
    this.resources = null

    res.leftGeo.dispose()
    res.rightGeo.dispose()
    res.dotGeo.dispose()
    res.leftMat.dispose()
    res.rightMat.dispose()
    res.dotMat.dispose()
    res.envTarget.dispose()
    res.pmrem.dispose()
    res.renderer.dispose()
    if (forceContextLoss) {
      res.renderer.forceContextLoss()
    }
  }

  dispose(): void {
    if (this.disposed) {
      return
    }
    this.disposed = true
    this.stop()
    this.unsubReduced()
    window.removeEventListener('scroll', this.handleReducedScroll)
    if (this.reducedScrollFrame !== 0) {
      window.cancelAnimationFrame(this.reducedScrollFrame)
      this.reducedScrollFrame = 0
    }
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored)
    this.releaseResources(true)
  }
}

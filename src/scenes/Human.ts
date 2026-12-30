import * as T from 'three'
import { Kit } from '@/geometry/kit'
import { get, motion, set } from '@/experience/state'
import { site } from '@/config/site'
import { levels } from '@/config/quality'
import { rng } from '@/lib/math'
import { common } from '@/shaders/environment'
import { facialAnatomyTexture } from './FacialAnatomy'
import { attachSkull } from './Skull'
import {
  portraitDustFragment,
  portraitDustVertex,
  portraitFragment,
  portraitVertex,
} from '@/shaders/portrait'

const portraitWidth = 3.02
const portraitHeight = 4.53

function portraitRelief(brightness: number) {
  return T.MathUtils.smoothstep(brightness, 0.04, 0.78) * 0.052
}

function samplePortrait(image: CanvasImageSource, count: number, random: () => number) {
  const width = 600
  const height = 900
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Could not create a canvas to sample portrait particles')
  context.drawImage(image, 0, 0, width, height)
  const pixels = context.getImageData(0, 0, width, height).data
  const subject: number[] = []
  for (let i = 0; i < width * height; i++) {
    const brightness = (pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2]) / 3
    if (brightness > 24) subject.push(i)
  }
  if (subject.length === 0) throw new Error('Portrait image contains no visible subject pixels')

  const positions = new Float32Array(count * 3)
  const imageUv = new Float32Array(count * 2)
  const seed = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const pixel = subject[Math.floor(random() * subject.length)] ?? subject[0]!
    const x = pixel % width
    const y = Math.floor(pixel / width)
    const u = (x + random()) / width
    const v = 1 - (y + random()) / height
    const brightness =
      (pixels[pixel * 4]! + pixels[pixel * 4 + 1]! + pixels[pixel * 4 + 2]!) / (3 * 255)
    positions[i * 3] = (u - 0.5) * portraitWidth
    positions[i * 3 + 1] = (v - 0.5) * portraitHeight
    positions[i * 3 + 2] = portraitRelief(brightness)
    imageUv[i * 2] = u
    imageUv[i * 2 + 1] = v
    seed[i * 3] = random()
    seed[i * 3 + 1] = random()
    seed[i * 3 + 2] = random()
  }
  return { positions, imageUv, seed }
}

export function human(k: Kit) {
  const head = k.group([2.57, 3.82, 1])
  k.portraitHead = head
  k.portraitSize.set(portraitWidth * 1.08, portraitHeight * 1.08)
  const params = {
    cursor: { value: new T.Vector2(0.5, 0.5) },
    flow: { value: new T.Vector2() },
    pressure: { value: 0 },
    pulse: { value: 0 },
    amount: { value: 0 },
    held: { value: 0 },
    anatomy: { value: k.trackTexture(facialAnatomyTexture()) },
  }
  const skull = attachSkull(k, head, params.amount)
  const portraitGeometry = k.geometry(
    'portrait-image',
    () => new T.PlaneGeometry(portraitWidth, portraitHeight, 144, 216),
  )
  const particleGeometry = new T.BufferGeometry()
  const count = levels[2].points
  particleGeometry.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  particleGeometry.setAttribute('imageUv', new T.BufferAttribute(new Float32Array(count * 2), 2))
  particleGeometry.setAttribute('seed', new T.BufferAttribute(new Float32Array(count * 3), 3))
  particleGeometry.setDrawRange(0, 0)
  let particlesReady = false
  let portraitMaterial: T.ShaderMaterial | null = null

  const portrait = k.trackTexture(
    new T.TextureLoader().load(
      site.portrait,
      (texture) => {
        if (!(texture.image instanceof HTMLImageElement)) {
          console.error('The portrait asset did not decode to an image')
          set({ status: 'static' })
          return
        }
        try {
          const random = rng(537)
          const samples = samplePortrait(texture.image, count, random)
          particleGeometry.setAttribute('position', new T.BufferAttribute(samples.positions, 3))
          particleGeometry.setAttribute('imageUv', new T.BufferAttribute(samples.imageUv, 2))
          particleGeometry.setAttribute('seed', new T.BufferAttribute(samples.seed, 3))
          particleGeometry.setDrawRange(0, count)
          particlesReady = true
          if (portraitMaterial) portraitMaterial.visible = true
        } catch (error) {
          console.error('Could not prepare portrait particles', error)
          set({ status: 'static' })
        }
      },
      undefined,
      (error) => {
        console.error('Could not load the portrait asset', error)
        set({ status: 'static' })
      },
    ),
  )
  portrait.colorSpace = T.SRGBColorSpace
  portrait.minFilter = T.LinearMipmapLinearFilter
  portrait.magFilter = T.LinearFilter
  portrait.generateMipmaps = true

  portraitMaterial = k.shader(
    portraitFragment,
    { ...params, portrait: { value: portrait } },
    portraitVertex,
  )
  portraitMaterial.side = T.DoubleSide
  portraitMaterial.transparent = true
  portraitMaterial.depthWrite = false
  portraitMaterial.visible = false
  const image = new T.Mesh(portraitGeometry, portraitMaterial)
  image.frustumCulled = false
  image.renderOrder = 1
  head.add(image)

  const dust = k.shader(
    portraitDustFragment,
    { ...params, portrait: { value: portrait } },
    portraitDustVertex,
  )
  dust.transparent = true
  dust.depthWrite = false
  dust.blending = T.AdditiveBlending
  const particles = new T.Points(particleGeometry, dust)
  particles.frustumCulled = false
  particles.renderOrder = 2
  head.add(particles)

  const proxy = k.mesh(
    new T.SphereGeometry(1, 32, 24).scale(1.26, 1.92, 0.35),
    k.flat(),
    [0, 0.03, 0],
    [1, 1, 1],
    head,
  )
  proxy.visible = false
  k.picks.push({ object: proxy, id: 0 })
  const inspection = { yaw: 0, pitch: 0, roll: 0 }
  k.glow([2.6, 3.9, -1.7], 12, 12, 0.37, [0.41, 0.32, 0.54])
  const vault = k.shader(
    common +
      `
    uniform float phase;
    void main(){
      vec2 s=p.xy-vec2(1.7+phase*2.1,4.);
      vec2 a=s*.69*(1.+.0029*dot(s,s));
      vec2 q=abs(fract(a)-.5)/max(fwidth(a),vec2(.0001));
      float line=1.-smoothstep(.1,.93,min(q.x,q.y));
      float falloff=1.-smoothstep(4.,15.,length(s));
      float gain=(.068+.55*smoothstep(.04,.42,abs(phase)))*falloff;
      gl_FragColor=vec4(vec3(1.),line*gain);
    }`,
  )
  vault.depthWrite = false
  vault.transparent = true
  vault.blending = T.AdditiveBlending
  k.plane([0, 4, -5], 52, 30, vault)
  k.dust(89)

  const yaw =
    process.env.NODE_ENV === 'development' ? new URLSearchParams(location.search).get('yaw') : null
  let lastCursorX = 0.5
  let lastCursorY = 0.5
  let cursorReady = false
  let lastHoldTime = 0
  k.ticks.push((time, dt, offset) => {
    const active = k.active && !get().menu
    const holding = active && motion.hold
    if (holding) {
      const now = performance.now()
      const elapsed = lastHoldTime ? Math.min(1, (now - lastHoldTime) / 1000) : 0
      // Fracture the marble immediately, then give each layer time to read.
      const duration = params.amount.value >= 0.82 ? 13 : 7.8
      const next = get().reduced
        ? 0.77
        : Math.min(1, Math.max(0.115, params.amount.value) + elapsed / duration)
      params.amount.value = skull.ready ? next : Math.min(0.46, next)
      lastHoldTime = now
    } else {
      lastHoldTime = 0
      params.amount.value = T.MathUtils.damp(params.amount.value, 0, get().reduced ? 18 : 3.7, dt)
    }
    k.dispersed = params.amount.value
    params.held.value = Number(holding)
    skull.update(params.amount.value, k.quality)
    if (params.amount.value < 0.002) params.amount.value = 0
    params.pressure.value = T.MathUtils.damp(
      params.pressure.value,
      active && motion.over && motion.inside && !get().reduced ? 1 : 0,
      6,
      dt,
    )
    if (active && motion.over && motion.inside) {
      const cursorX = motion.contactX / portraitWidth + 0.5
      const cursorY = motion.contactY / portraitHeight + 0.5
      params.cursor.value.set(cursorX, cursorY)
      const velocityX = cursorReady && dt > 0 ? (cursorX - lastCursorX) / dt : 0
      const velocityY = cursorReady && dt > 0 ? (cursorY - lastCursorY) / dt : 0
      params.flow.value
        .set(
          T.MathUtils.damp(params.flow.value.x, velocityX, 16, dt),
          T.MathUtils.damp(params.flow.value.y, velocityY, 16, dt),
        )
        .clampLength(0, 2.8)
      lastCursorX = cursorX
      lastCursorY = cursorY
      cursorReady = true
    } else {
      params.flow.value.multiplyScalar(Math.exp(-dt * 2.7))
      cursorReady = false
    }
    params.pulse.value = T.MathUtils.damp(params.pulse.value, motion.facePulse, 12, dt)
    const inspecting = active && motion.over && motion.inside && !get().reduced
    const localX = T.MathUtils.clamp(motion.contactX / (portraitWidth * 0.5), -1, 1)
    const localY = T.MathUtils.clamp(motion.contactY / (portraitHeight * 0.5), -1, 1)
    inspection.yaw = T.MathUtils.damp(inspection.yaw, inspecting ? localX * 0.18 : 0, 3.6, dt)
    inspection.pitch = T.MathUtils.damp(inspection.pitch, inspecting ? -localY * 0.12 : 0, 3.6, dt)
    inspection.roll = T.MathUtils.damp(inspection.roll, inspecting ? -localX * 0.028 : 0, 3.6, dt)
    dust.blending = get().light ? T.NormalBlending : T.AdditiveBlending
    particleGeometry.setDrawRange(0, particlesReady ? levels[k.quality].points : 0)
    const narrow = 1 - T.MathUtils.smoothstep(innerWidth / innerHeight, 0.52, 1.39)
    head.scale.setScalar(1.36 - 0.355 * narrow)
    head.position.y = 3.71 + 0.435 * narrow
    head.rotation.y =
      (yaw ? Number(yaw) : -0.48 + 0.255 * narrow + offset * 2.24 - k.take * 0.68) + inspection.yaw
    head.rotation.z = -0.065 + 0.05 * offset + inspection.roll
    head.rotation.x = 0.059 + 0.056 * Math.sin(offset * 6) - k.take * 0.091 + inspection.pitch
    void time
  })
}

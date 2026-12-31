import { exit } from '@/scenes/Exit'
import { machine } from '@/scenes/Machine'
import { assemblyLayout } from '@/geometry/assembly'
import { gallery } from '@/scenes/Gallery'
import { human } from '@/scenes/Human'
import * as T from 'three'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { easing } from 'maath'
import { Kit, type V } from '@/geometry/kit'
import { stoneNoise } from '@/geometry/noise'
import { city } from '@/scenes/City'
import { labyrinth } from '@/scenes/Labyrinth'
import { entrance } from '@/scenes/Entrance'
import { quadVertex, postFragment } from '@/shaders/post'
import { levels, options } from '@/config/quality'
import {
  compose,
  transition,
  clamp,
  smooth,
  room,
  lastStop,
  cinemaRoll,
  cinemaSpan,
} from './transition'
import { get, motion, set } from './state'

const lamps: V[] = [
  [-22, 12, 5],
  [0, 10, -24],
  [0.66, 2.6, -1.72],
  [4, 1, 3],
  [0, 3, 1],
  [2.3, 3, 0],
  [3.3, 3, -1],
]
const backgrounds = [0x111124, 0xbab9c2, 0xbab9c2, 0x111114, 0x17151d, 0x1a181c, 0x131215]
const stages = [city, labyrinth, entrance, human, gallery, machine, exit]

export class Renderer {
  kits: (Kit | undefined)[] = []
  factorySparks = assemblyLayout.sparkStations.map(() => new T.Vector4())
  sparkAnchor = new T.Vector3()
  world = new T.Scene()
  sky = new T.Color()
  cityFog = new T.FogExp2(0x090f18, 0.0085)
  cityFrame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  cityBloom?: UnrealBloomPass
  cityBloomWidth = 0
  cityBloomHeight = 0
  maxAnisotropy = 1
  cityHdr = false
  rendererInitialized = false
  texture = stoneNoise()
  reflection = new T.WebGLRenderTarget(1, 1)
  frames: T.WebGLRenderTarget[]
  quadCamera = new T.OrthographicCamera()
  uniforms = {
    first: { value: null as T.Texture | null },
    second: { value: null as T.Texture | null },
    px: { value: new T.Vector2() },
    progress: { value: 0 },
    energy: { value: 0 },
    time: { value: 0 },
    grain: { value: 0 },
    curve: { value: 0 },
    exposure: { value: 1 },
    bloom: { value: 0 },
    crt: { value: 0 },
    cut: { value: 0 },
    daylight: { value: 0 },
    human: { value: 0 },
    tissue: { value: 0 },
    city: { value: 0 },
    continuous: { value: 0 },
    water: { value: 0 },
    cityOptics: { value: new T.Vector4() },
    humanBounds: { value: new T.Vector4(0.5, 0.5, 0.3, 0.42) },
    drive: { value: 0 },
    machine: { value: 0 },
    factorySparks: { value: this.factorySparks },
  }
  quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: postFragment,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  )
  ray = new T.Raycaster()
  mouse = new T.Vector2()
  hits: T.Intersection[] = []
  portraitCorners = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  pointer = { x: 0, y: 0 }
  measureResources = new URLSearchParams(location.search).has('measure')
  width = 0
  height = 0
  frameCount = 0
  elapsed = 0
  slow = 0
  started = false
  pose = [0, 0, 0, 0, 0, 0]
  room = -1
  arrival = 0
  expanding = 0
  constructor(a: T.WebGLRenderTarget, b: T.WebGLRenderTarget) {
    this.frames = [a, b]
    this.uniforms.first.value = a.texture
    this.uniforms.second.value = b.texture
    this.quad.frustumCulled = false
    this.world.background = this.sky
  }
  prepare(i: number): Kit {
    if (!this.kits[i]) {
      const shaderRoom = i === room.city ? -1 : i - 2
      const k = new Kit(shaderRoom, this.texture, this.reflection.texture, lamps[i])
      k.quality = get().quality
      k.maxAnisotropy = this.maxAnisotropy
      stages[i](k)
      this.kits[i] = k
    }
    return this.kits[i]!
  }
  render(gl: T.WebGLRenderer, camera: T.PerspectiveCamera, dt: number) {
    if (!this.rendererInitialized) {
      this.rendererInitialized = true
      this.maxAnisotropy = gl.capabilities.getMaxAnisotropy()
      this.cityHdr = gl.extensions.has('EXT_color_buffer_float')
      if (!this.cityHdr) this.cityFrame.texture.type = T.UnsignedByteType
      gl.toneMapping = T.ACESFilmicToneMapping
      gl.toneMappingExposure = 1.05
      gl.outputColorSpace = T.SRGBColorSpace
    }
    const state = get(),
      q = levels[state.quality]
    const info = transition(motion.scroll, state.reduced)
    const index = info.index
    const active = info.active
    const isolate = active === room.gallery && state.project !== null
    const rawBlend = isolate ? Number(index === room.human) : info.blend
    // Avoid rendering a nearly invisible room at the ends of a transition.
    const blend = rawBlend < 0.001 ? 0 : rawBlend > 0.999 ? 1 : rawBlend
    const energy = isolate ? 0 : info.energy
    const staticFrame = state.reduced || state.still
    this.width = gl.domElement.width
    this.height = gl.domElement.height
    if (!this.width || !this.height) return
    gl.info.autoReset = false
    gl.info.reset()
    const delta = Math.min(0.2, dt)
    const now = performance.now() / 1000
    if (!staticFrame) motion.time += delta
    motion.facePulse = Math.max(0, motion.facePulse - delta * 2.6)
    easing.damp(this.pointer, 'x', staticFrame ? 0 : motion.x, 0.31, delta)
    easing.damp(this.pointer, 'y', staticFrame ? 0 : motion.y, 0.31, delta)
    if (active !== this.room) {
      this.room = active
      this.arrival = now - (motion.skipArrival === active ? 10 : 0)
    }
    // Start the destination's own camera take after the travelling shot lands.
    if (motion.travelTarget === active) this.arrival = now
    if (motion.arrivalScene === active) {
      this.arrival = now
      motion.arrivalScene = -1
    }
    if (state.project !== null) motion.expanded = state.project
    this.expanding = staticFrame
      ? Number(state.project !== null)
      : clamp(this.expanding + (state.project === null ? -delta / 0.65 : delta / 0.88))
    motion.focus = smooth(this.expanding)
    if (this.expanding === 0) motion.expanded = -1
    const w = this.width,
      h = this.height,
      aspect = w / h
    const mobile = 1 - T.MathUtils.smoothstep(aspect, 0.62, 1.45)
    this.reflection.setSize(Math.ceil(w * q.reflection), Math.ceil(h * q.reflection))
    for (let j = 0; j < 2; j++) {
      if ((j === 1 && blend === 0) || (j === 0 && blend === 1)) continue
      const i = index + j
      const k = this.prepare(i)
      if (i === room.city && !k.assetsReady) return
      const frame = i === room.city ? this.cityFrame : this.frames[j]
      if (j === 0) this.uniforms.first.value = frame.texture
      else this.uniforms.second.value = frame.texture
      const offset = state.reduced && i !== room.labyrinth ? 0 : motion.scroll - i
      k.take = compose(
        this.pose,
        i,
        offset,
        mobile,
        staticFrame || active !== i ? 100 : now - this.arrival,
      )
      const phase = i === room.labyrinth ? motion.scroll - room.entrance : offset
      k.shared.phase.value = phase
      k.shared.daylight.value = Number(state.light)
      this.world.fog = i === room.city ? this.cityFog : null
      this.world.add(k.root)
      k.active = active === i || (i === room.labyrinth && active === room.entrance)
      k.quality = state.quality
      k.resolution.set(w, h)
      k.shared.time.value = motion.time
      this.sky.setHex(state.light ? 0xe4e4e0 : backgrounds[i], T.LinearSRGBColorSpace)
      frame.setSize(w, h)
      const parallax = options.parallax * (1 - motion.focus)
      const pose = this.pose
      const parallaxJoin =
        i === room.city || i === room.labyrinth
          ? 0
          : i === room.entrance
            ? smooth((offset + 0.285) / 0.285)
            : 1
      const walkPose = i === room.labyrinth || i === room.city ? motion.walkPose : null
      if (walkPose && walkPose.weight > 0) {
        const w = walkPose,
          f = w.weight * smooth((motion.scroll - cinemaSpan) / 0.12)
        // Arcing around the basin keeps the viewpoint outside the stone even
        // if the visitor approached from the far side of the hall.
        if (motion.scroll < 0.9) {
          pose[0] += w.x * f
        } else if (f < 1) {
          const angle = Math.atan2(w.x, w.z - 15) * f
          const radius = (pose[2] - 15) * (1 - f) + Math.hypot(w.x, w.z - 15) * f
          pose[0] = Math.sin(angle) * radius
          pose[2] = 15 + Math.cos(angle) * radius
        } else {
          pose[0] = w.x - (i === room.city ? 22 : 0)
          pose[2] = w.z - (i === room.city ? 59.2 : 0)
        }
        pose[1] += w.bob * f
        const headPitch = w.reach || motion.scroll < 0.91 ? w.pitch : w.pitch + pose[3] + 0.09
        pose[3] += (headPitch - pose[3]) * f
        pose[4] = w.yaw * f
      }
      const x = pose[0] + this.pointer.x * 0.155 * parallax * parallaxJoin
      const y = pose[1] + this.pointer.y * 0.105 * parallax * parallaxJoin
      const z = pose[2]
      const pitch = pose[3]
      camera.position.set(x, y, z)
      camera.aspect = aspect
      camera.fov =
        (pose[5] + (i === room.labyrinth ? 0 : energy * 3.4)) /
        (i === room.city ? motion.cinemaZoom : 1)
      const roll = i === room.city ? cinemaRoll(offset / cinemaSpan) : 0
      camera.rotation.set(
        pitch,
        pose[4] - this.pointer.x * 0.011 * parallax * parallaxJoin,
        roll,
        'YXZ',
      )
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if (i === room.machine) {
        assemblyLayout.sparkStations.forEach((station, emitter) => {
          const side = emitter % 2 ? -1 : 1
          this.sparkAnchor
            .set(assemblyLayout.center + side * 0.72, 1.12, 5 + station * assemblyLayout.pitch)
            .project(camera)
          const visible =
            Number(this.sparkAnchor.z > -1 && this.sparkAnchor.z < 1) *
            Number(Math.abs(this.sparkAnchor.x) < 1 && Math.abs(this.sparkAnchor.y) < 1)
          this.factorySparks[emitter].set(
            (this.sparkAnchor.x + 1) * 0.5,
            (this.sparkAnchor.y + 1) * 0.5,
            visible,
            emitter * 0.187,
          )
        })
      }
      if (k.active && k.picks.length && state.project === null && !state.menu && !state.still) {
        // A click may arrive between frames, particularly on touch screens.
        const click = i === room.gallery ? motion.pick : null
        if (click) this.mouse.set(...click)
        else this.mouse.set(motion.x, motion.y)
        this.ray.setFromCamera(this.mouse, camera)
        let id: number | null = null
        k.root.updateMatrixWorld()
        for (const pick of k.picks) {
          this.hits.length = 0
          this.ray.intersectObject(pick.object, false, this.hits)
          if (this.hits.length && (motion.inside || click)) {
            id = pick.id
            const local = pick.object.worldToLocal(this.hits[0].point)
            k.shared.hit.value.copy(local)
            motion.contactX = local.x
            motion.contactY = local.y
            break
          }
        }
        if (i === room.human && motion.faceClick) {
          if (id === 0 && !state.reduced) motion.facePulse = 1
          motion.faceClick = false
        }
        if (click) {
          motion.pick = null
          if (id !== null) set({ project: id })
        }
        motion.over = id !== null
        if (i === room.gallery && state.hover !== (motion.label ?? id))
          set({ hover: motion.label ?? id })
      }
      const over =
        k.active &&
        !state.menu &&
        state.project === null &&
        motion.over &&
        motion.inside &&
        !staticFrame
      k.shared.proximity.value = T.MathUtils.damp(
        k.shared.proximity.value,
        Number(over),
        over ? 9 : 5,
        delta,
      )
      if (k.active) {
        const action = over ? (i === room.gallery ? 'open' : i === room.human ? 'hold' : 'probe') : ''
        if (document.documentElement.dataset.action !== action)
          document.documentElement.dataset.action = action
        if (this.measureResources) gl.domElement.dataset.proximity = k.shared.proximity.value.toFixed(3)
      }
      k.ticks.forEach((fn) => fn(motion.time, delta, phase))
      if (i === room.human && k.portraitHead) this.updatePortraitBounds(k, camera)
      if (k.floor && !(i === room.gallery && motion.focus === 1)) {
        k.floor.visible = false
        camera.position.y = -y
        camera.rotation.x = -pitch
        gl.setRenderTarget(this.reflection)
        gl.render(this.world, camera)
        k.floor.visible = true
        camera.position.y = y
        camera.rotation.x = pitch
      }
      gl.setRenderTarget(frame)
      gl.render(this.world, camera)
      if (i === room.city && this.cityHdr && state.quality > 0) {
        if (!this.cityBloom) this.cityBloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.45, 0.55, 0.92)
        const bw = Math.max(1, Math.round(w * 0.45)),
          bh = Math.max(1, Math.round(h * 0.45))
        if (bw !== this.cityBloomWidth || bh !== this.cityBloomHeight) {
          this.cityBloom.setSize(bw, bh)
          this.cityBloomWidth = bw
          this.cityBloomHeight = bh
        }
        this.cityBloom.render(gl, frame, frame, delta, false)
      }
      this.world.remove(k.root)
    }
    const u = this.uniforms
    u.px.value.set(1 / w, 1 / h)
    u.time.value = motion.time
    u.daylight.value = Number(state.light)
    u.human.value = Number(
      active === room.human && motion.inside && motion.over && !state.reduced && !isolate,
    )
    u.tissue.value =
      active === room.human && !isolate
        ? T.MathUtils.smoothstep(this.kits[room.human]?.dispersed ?? 0, 0.025, 0.16)
        : 0
    u.machine.value = isolate
      ? 0
      : index === room.machine
        ? 1 - blend
        : index === room.gallery
          ? blend
          : 0
    u.progress.value = blend
    u.continuous.value = Number((index === room.city || index === room.labyrinth) && blend > 0)
    u.water.value = state.reduced
      ? 0
      : smooth((motion.scroll - 1.844) / 0.018) * (1 - smooth((motion.scroll - 1.92) / 0.075))
    u.energy.value = energy
    u.grain.value = options.grain
    const inLab = motion.scroll >= cinemaSpan && motion.scroll < room.entrance
    u.curve.value = inLab ? 0 : options.curve
    u.exposure.value = options.exposure
    u.bloom.value = q.bloom
    u.city.value = index === room.city ? 1 - blend : 0
    const ct = clamp(motion.scroll / cinemaSpan)
    const pass =
      index === room.city && !state.reduced
        ? smooth((ct - 0.38) / 0.05) * (1 - smooth((ct - 0.47) / 0.055))
        : 0
    const fall =
      index === room.city && !state.reduced
        ? smooth((ct - 0.55) / 0.09) * (1 - smooth((ct - 0.81) / 0.08))
        : 0
    const flare =
      index === room.city ? smooth((ct - 0.34) / 0.06) * (1 - smooth((ct - 0.47) / 0.07)) : 0
    u.cityOptics.value.set(pass, fall, flare, ct)
    u.cut.value = index === room.labyrinth ? 0 : index - 2
    u.drive.value =
      inLab || state.reduced || isolate || index === room.city
        ? 0
        : smooth(Math.abs(motion.scroll - active) / 0.38)
    u.crt.value =
      inLab || state.reduced || index === room.city
        ? 0
        : 0.3 + 0.62 * (index === room.human ? 1 - blend : index === room.entrance ? blend : 0)
    gl.setRenderTarget(null)
    gl.render(this.quad, this.quadCamera)
    if (this.measureResources) {
      const data = gl.domElement.dataset
      data.offset = motion.scroll.toFixed(4)
      data.take = this.kits[active]?.take.toFixed(3)
      data.focus = motion.focus.toFixed(3)
      data.expanded = String(motion.expanded)
      data.dispersion = String(this.kits[room.human]?.dispersed ?? 0)
      data.blend = blend.toFixed(3)
      data.pose = this.pose.join(',')
      data.camera = [
        camera.position.x,
        camera.position.y,
        camera.position.z,
        camera.rotation.x,
        camera.rotation.y,
        camera.fov,
      ].join(',')
      data.curve = String(u.curve.value)
      data.zoom = motion.cinemaZoom.toFixed(3)
      gl.domElement.dataset.resources = gl.info.memory.geometries + '/' + gl.info.memory.textures
    }
    if (!this.started && (this.kits[room.city]?.assetsReady ?? true)) {
      this.started = true
      set({ status: 'ready' })
    }
    // Generate only the next environment, and only once the current view has settled.
    if (
      energy < 0.01 &&
      state.quality > 0 &&
      active < lastStop &&
      !this.kits[active + 1] &&
      this.frameCount > 8
    )
      this.prepare(active + 1)
    if (!state.still) this.measure(gl, dt)
  }
  updatePortraitBounds(k: Kit, camera: T.PerspectiveCamera) {
    const head = k.portraitHead
    if (!head) return
    k.root.updateMatrixWorld(true)
    const halfWidth = k.portraitSize.x * 0.5
    const halfHeight = k.portraitSize.y * 0.5
    const points = this.portraitCorners
    points[0]!.set(-halfWidth, -halfHeight, 0).applyMatrix4(head.matrixWorld).project(camera)
    points[1]!.set(halfWidth, -halfHeight, 0).applyMatrix4(head.matrixWorld).project(camera)
    points[2]!.set(halfWidth, halfHeight, 0).applyMatrix4(head.matrixWorld).project(camera)
    points[3]!.set(-halfWidth, halfHeight, 0).applyMatrix4(head.matrixWorld).project(camera)
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const point of points) {
      minX = Math.min(minX, point.x)
      minY = Math.min(minY, point.y)
      maxX = Math.max(maxX, point.x)
      maxY = Math.max(maxY, point.y)
    }
    this.uniforms.humanBounds.value.set(
      0.5 + (minX + maxX) * 0.25,
      0.5 + (minY + maxY) * 0.25,
      Math.max((maxX - minX) * 0.275, 0.012),
      Math.max((maxY - minY) * 0.275, 0.012),
    )
  }
  measure(gl: T.WebGLRenderer, dt: number) {
    this.elapsed += dt
    this.frameCount++
    if (this.elapsed < 1.5) return
    motion.fps = Math.round(this.frameCount / this.elapsed)
    motion.draws = gl.info.render.calls
    motion.triangles = gl.info.render.triangles
    motion.textures = gl.info.memory.textures
    motion.geometries = gl.info.memory.geometries
    motion.dpr = gl.getPixelRatio()
    this.elapsed = 0
    this.frameCount = 0
    this.slow = motion.fps < 32 ? this.slow + 1 : 0
    if (this.slow >= 2 && get().quality > 0 && !get().manual) {
      set({ quality: get().quality - 1 })
      this.slow = 0
    }
  }
  dispose() {
    new Set(this.kits).forEach((k) => k?.dispose())
    this.texture.dispose()
    this.reflection.dispose()
    this.cityFrame.dispose()
    this.cityBloom?.dispose()
    this.quad.geometry.dispose()
    this.quad.material.dispose()
  }
}

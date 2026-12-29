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
import { entrance } from '@/scenes/Entrance'
import { labyrinth } from '@/scenes/Labyrinth'
import { labMotion } from './labyrinthMotion'
import { altarZ } from './labyrinthLayout'
import { quadVertex, postFragment } from '@/shaders/post'
import { levels, options } from '@/config/quality'
import { compose, transition, clamp, smooth, room, lastStop, cinemaRoll, cinemaSpan } from './transition'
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
const backgrounds = [0x111124, 0x292e33, 0xbab9c2, 0x111114, 0x17151d, 0x1a181c, 0x131215]
const stages = [city, labyrinth, entrance, human, gallery, machine, exit]

export class Renderer {
  kits: (Kit | undefined)[] = []
  factorySparks = assemblyLayout.sparkStations.map(() => new T.Vector4())
  sparkAnchor = new T.Vector3()
  world = new T.Scene()
  sky = new T.Color()
  cityFog = new T.FogExp2(0x090f18, .0085)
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
    city: { value: 0 },
    waterDive: { value: -1 },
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
  labPoint = new T.Vector3()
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
  prepare(i: number) {
    if (!this.kits[i]) {
      const shaderRoom = i === room.labyrinth ? 6 : i === room.city ? -1 : i - 2
      const k = new Kit(shaderRoom, this.texture, this.reflection.texture, lamps[i])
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
    const diving = state.exploring && labMotion.diving
    const index = diving ? room.labyrinth : info.index
    const active = diving ? room.labyrinth : info.active
    const isolate = active === room.gallery && state.project !== null
    const rawBlend = diving ? smooth(labMotion.dive) : isolate ? Number(index === room.human) : info.blend
    // Avoid rendering a nearly invisible room at the ends of a transition.
    const blend = rawBlend < .001 ? 0 : rawBlend > .999 ? 1 : rawBlend
    const energy = diving ? 4 * blend * (1 - blend) : isolate ? 0 : info.energy
    const staticFrame = state.reduced || state.still
    this.width = gl.domElement.width
    this.height = gl.domElement.height
    if (!this.width || !this.height) return
    gl.info.autoReset = false
    gl.info.reset()
    const delta = Math.min(0.2, dt)
    if (state.exploring) {
      labMotion.step(delta, state.reduced || state.still)
      if (labMotion.near !== state.labNear) set({ labNear: labMotion.near })
      if (labMotion.dive >= 1 && !labMotion.completed) {
        labMotion.completed = true
        requestAnimationFrame(() => motion.finishLab())
      }
    }
    if (!staticFrame) motion.time += delta
    motion.facePulse = Math.max(0, motion.facePulse - delta * 2.6)
    easing.damp(this.pointer, 'x', staticFrame ? 0 : motion.x, 0.31, delta)
    easing.damp(this.pointer, 'y', staticFrame ? 0 : motion.y, 0.31, delta)
    if (active !== this.room) {
      this.room = active
      this.arrival = motion.time - (motion.skipArrival === active ? 10 : 0)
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
      const offset = diving || state.reduced ? 0 : motion.scroll - i
      k.take = compose(
        this.pose,
        i,
        offset,
        mobile,
        staticFrame || active !== i ? 100 : motion.time - this.arrival,
      )
      k.shared.phase.value = offset
      k.shared.daylight.value = Number(state.light)
      this.world.fog = i === room.city ? this.cityFog : null
      this.world.add(k.root)
      k.active = active === i
      k.quality = state.quality
      k.resolution.set(w, h)
      k.shared.time.value = motion.time
      this.sky.setHex(state.light ? 0xe4e4e0 : backgrounds[i], T.LinearSRGBColorSpace)
      frame.setSize(w, h)
      const parallax = options.parallax * (1 - motion.focus)
      const pose = this.pose
      const localLab = i === room.labyrinth && state.exploring
      const dive = localLab ? smooth(labMotion.dive) : 0
      const x = localLab ? labMotion.x * (1 - dive) : pose[0] + (i === room.city ? 0 : this.pointer.x * 0.155 * parallax)
      const y = localLab ? 1.65 - dive * 2.3 : pose[1] + (i === room.city ? 0 : this.pointer.y * 0.105 * parallax)
      const z = localLab ? labMotion.z * (1 - dive) + (-24) * dive : pose[2]
      const pitch = localLab ? labMotion.pitch * (1 - dive) - dive * 1.35 : pose[3]
      camera.position.set(x, y, z)
      camera.aspect = aspect
      camera.fov = (pose[5] + energy * 3.4) / (i === room.city ? motion.cinemaZoom : 1)
      const roll = i === room.city ? cinemaRoll(offset / cinemaSpan) : 0
      camera.rotation.set(pitch, localLab ? labMotion.yaw * (1 - dive) : pose[4] - (i === room.city ? 0 : this.pointer.x * 0.011 * parallax), roll, 'YXZ')
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if (localLab) {
        const dx = labMotion.x, dz = labMotion.z - altarZ
        const distance = Math.max(.001, Math.hypot(dx, dz))
        this.labPoint.set(dx / distance * 1.65, .59, altarZ + dz / distance * 1.65).project(camera)
        labMotion.rim.x = this.labPoint.x
        labMotion.rim.y = this.labPoint.y
        labMotion.rim.visible = this.labPoint.z > -1 && this.labPoint.z < 1 &&
          Math.abs(this.labPoint.x) < 1 && Math.abs(this.labPoint.y) < 1
      }
      if (i === room.machine) {
        assemblyLayout.sparkStations.forEach((station, emitter) => {
          const side = emitter % 2 ? -1 : 1
          this.sparkAnchor
            .set(
              assemblyLayout.center + side * 0.72,
              1.12,
              5 + station * assemblyLayout.pitch,
            )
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
        if (i === room.gallery && state.hover !== (motion.label ?? id)) set({ hover: motion.label ?? id })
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
      k.ticks.forEach((fn) => fn(motion.time, delta, offset))
      if (i === room.human && k.portraitHead) this.updatePortraitBounds(k, camera)
      if (k.floor && !(i === room.gallery && motion.focus === 1)) {
        k.floor.visible = false
        if (k.reflectionSurface) k.reflectionSurface.visible = false
        camera.position.y = -y
        camera.rotation.x = -pitch
        gl.setRenderTarget(this.reflection)
        gl.render(this.world, camera)
        k.floor.visible = true
        if (k.reflectionSurface) k.reflectionSurface.visible = true
        camera.position.y = y
        camera.rotation.x = pitch
      }
      gl.setRenderTarget(frame)
      gl.render(this.world, camera)
      if (i === room.city && this.cityHdr && state.quality > 0) {
        if (!this.cityBloom) this.cityBloom = new UnrealBloomPass(new T.Vector2(1, 1), .45, .55, .92)
        const bw = Math.max(1, Math.round(w * .45)), bh = Math.max(1, Math.round(h * .45))
        if (bw !== this.cityBloomWidth || bh !== this.cityBloomHeight) {
          this.cityBloom.setSize(bw, bh)
          this.cityBloomWidth = bw; this.cityBloomHeight = bh
        }
        this.cityBloom.render(gl, frame, frame, delta, false)
      }
      this.world.remove(k.root)
    }
    const u = this.uniforms
    u.px.value.set(1 / w, 1 / h)
    u.time.value = motion.time
    u.daylight.value = Number(state.light)
    u.human.value = Number(active === room.human && motion.inside && motion.over && !state.reduced && !isolate)
    u.machine.value = isolate ? 0 : index === room.machine ? 1 - blend : index === room.gallery ? blend : 0
    u.progress.value = blend
    u.waterDive.value = diving ? labMotion.dive : -1
    u.energy.value = energy
    u.grain.value = options.grain
    u.curve.value = options.curve
    u.exposure.value = options.exposure
    u.bloom.value = q.bloom
    u.city.value = index === room.city ? 1 - blend : 0
    const ct = clamp(motion.scroll / cinemaSpan)
    const pass = index === room.city && !state.reduced ? smooth((ct - .38) / .05) * (1 - smooth((ct - .47) / .055)) : 0
    const fall = index === room.city && !state.reduced ? smooth((ct - .55) / .09) * (1 - smooth((ct - .81) / .08)) : 0
    const flare = index === room.city ? smooth((ct - .34) / .06) * (1 - smooth((ct - .47) / .07)) : 0
    u.cityOptics.value.set(pass, fall, flare, ct)
    u.cut.value = index === room.labyrinth ? 0 : index - 2
    u.drive.value = state.reduced || isolate || index === room.city ? 0 : smooth(Math.abs(motion.scroll - active) / 0.38)
    u.crt.value = state.reduced || index === room.city ? 0 : 0.3 + 0.62 * (index === room.human ? 1 - blend : index === room.entrance ? blend : 0)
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
    this.kits.forEach((k) => k?.dispose())
    this.texture.dispose()
    this.reflection.dispose()
    this.cityFrame.dispose()
    this.cityBloom?.dispose()
    this.quad.geometry.dispose()
    this.quad.material.dispose()
  }
}

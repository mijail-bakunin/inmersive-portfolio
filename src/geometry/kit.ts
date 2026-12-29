import * as T from 'three'
import { common, floorFragment, skyFragment, surfaceFragment, worldVertex } from '@/shaders/environment'
import { rng } from '@/lib/math'
import { levels } from '@/config/quality'
export type V = [number, number, number]
export type Tick = (time: number, dt: number, offset: number) => void
export type Pick = { object: T.Object3D; id: number }
export class Kit {
  root = new T.Group()
  ticks: Tick[] = []
  picks: Pick[] = []
  geometries = new Map<string, T.BufferGeometry>()
  materials = new Map<string, T.Material>()
  textures = new Set<T.Texture>()
  disposers: (() => void)[] = []
  floor?: T.Mesh
  portraitHead?: T.Group
  portraitSize = new T.Vector2()
  resolution = new T.Vector2()
  assetsReady = true
  maxAnisotropy = 1
  quality = 1
  active = true
  take = 0
  dispersed = 0
  shared
  constructor(room: number, texture: T.Texture, reflection: T.Texture, lamp: V) {
    this.shared = {
      rock: { value: texture },
      phase: { value: 0 },
      daylight: { value: 0 },
      proximity: { value: 0 },
      hit: { value: new T.Vector3() },
      refl: { value: reflection },
      time: { value: 0 },
      room: { value: room },
      lamp: { value: new T.Vector3(...lamp) },
      resolution: { value: this.resolution },
    }
  }
  geometry(key: string, create: () => T.BufferGeometry) {
    if (!this.geometries.has(key)) this.geometries.set(key, create())
    return this.geometries.get(key)!
  }
  material(key: string, create: () => T.Material) {
    if (!this.materials.has(key)) this.materials.set(key, create())
    return this.materials.get(key)!
  }
  trackTexture(texture: T.Texture) {
    this.textures.add(texture)
    return texture
  }
  shader(fragmentShader: string, extra: Record<string, T.IUniform> = {}, vertexShader = worldVertex) {
    return new T.ShaderMaterial({
      fragmentShader,
      vertexShader,
      uniforms: { ...this.shared, ...extra },
    })
  }
  surface(kind = 0, brightness = 0.6) {
    return this.material(kind + '-' + brightness, () =>
      this.shader(surfaceFragment, { kind: { value: kind }, brightness: { value: brightness } }),
    )
  }
  flat(rgb: V = [1, 0.32, 0.07]) {
    return this.material(rgb.join(','), () => new T.MeshBasicMaterial({ color: new T.Color(...rgb) }))
  }
  group(pos: V, parent = this.root) {
    const g = new T.Group()
    g.position.set(...pos)
    parent.add(g)
    return g
  }
  mesh(geo: T.BufferGeometry, mat: T.Material, pos: V, scale: V, parent = this.root) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.scale.set(...scale)
    parent.add(mesh)
    return mesh
  }
  box(pos: V, size: V, mat = this.surface(), parent = this.root) {
    return this.mesh(
      this.geometry('box', () => new T.BoxGeometry()),
      mat,
      pos,
      size,
      parent,
    )
  }
  ball(pos: V, size: V, mat = this.surface(1, 1), parent = this.root, n = 40) {
    return this.mesh(
      this.geometry('sphere' + n, () => new T.SphereGeometry(1, n, n)),
      mat,
      pos,
      size,
      parent,
    )
  }
  tube(pos: V, r: number, h: number, mat = this.surface(2, 1), parent = this.root, n = 32) {
    return this.mesh(
      this.geometry('cyl' + n, () => new T.CylinderGeometry(1, 1, 1, n)),
      mat,
      pos,
      [r, h, r],
      parent,
    )
  }
  boxes(spec: [V, V][], mat: T.Material, parent = this.root) {
    const mesh = new T.InstancedMesh(
      this.geometry('box', () => new T.BoxGeometry()),
      mat,
      spec.length,
    )
    const m = new T.Matrix4()
    spec.forEach(([p, s], i) => mesh.setMatrixAt(i, m.makeScale(...s).setPosition(...p)))
    parent.add(mesh)
    return mesh
  }
  plane(pos: V, w: number, h: number, mat: T.Material, parent = this.root) {
    return this.mesh(
      this.geometry('plane', () => new T.PlaneGeometry()),
      mat,
      pos,
      [w, h, 1],
      parent,
    )
  }
  ground() {
    this.floor = this.plane([0, 0, -3], 84, 60, this.shader(floorFragment))
    this.floor.rotation.x = -Math.PI / 2
  }
  sky() {
    this.plane([0, 4, -32], 150, 100, this.shader(skyFragment))
  }
  glow(pos: V, w: number, h: number, intensity = 0.6, color: V = [1, 0.24, 0.055], parent = this.root) {
    const m = this.material('glow' + color.join('-') + intensity, () => {
      const m = this.shader(
        common +
          `
      uniform vec3 glowColor;
      void main(){ float d=length(st-.5)*2.;float alpha=pow(max(0.,1.-d),2.8);gl_FragColor=vec4(glowColor,alpha); }
      `,
        { glowColor: { value: new T.Vector3(...color).multiplyScalar(intensity) } },
      )
      m.transparent = true
      m.blending = T.AdditiveBlending
      m.depthWrite = false
      return m
    })
    return this.plane(pos, w, h, m, parent)
  }
  dust(seed = 14) {
    const rand = rng(seed),
      g = new T.BufferGeometry()
    const p = Float32Array.from(
      { length: levels[2].dust * 3 },
      (_, i) => (rand() - 0.5) * [24, 12, 14][i % 3] + [0, 5, 2][i % 3],
    )
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    const m = this.shader(
      `
      varying float a;
      void main(){gl_FragColor=vec4(1.,.79,.6,a*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}
    `,
      {},
      `
      uniform float time,phase;varying float a;
      void main(){
        vec3 p=position;
        p.x+=sin(p.z+time*.26)*.41;p.y+=cos(position.x+time*.18)*.54+phase*2.1;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        a=.63*abs(sin(position.x*5.+time*.38))*smoothstep(1.,4.,-mv.z);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(23./(-mv.z),1.,5.);
      }`,
    )
    m.transparent = true
    m.blending = T.AdditiveBlending
    m.depthWrite = false
    this.root.add(new T.Points(g, m))
    this.ticks.push(() => g.setDrawRange(0, levels[this.quality].dust))
  }
  dispose() {
    this.disposers.forEach((dispose) => dispose())
    const resources = new Set<T.Material | T.BufferGeometry>([
      ...this.geometries.values(),
      ...this.materials.values(),
    ])
    this.root.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
        resources.add(o.geometry)
        resources.add(o.material)
      }
      if (o instanceof T.InstancedMesh) o.dispose()
    })
    resources.forEach((r) => r.dispose())
    this.textures.forEach((texture) => texture.dispose())
    this.root.clear()
  }
}

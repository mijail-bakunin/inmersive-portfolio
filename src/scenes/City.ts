import { cityLandmarks } from './CityLandmarks'

import { loadCityAssets } from '@/scene/assets.js'
import { citySignMaterials, photoCrop, photoCutout } from '@/scene/photo'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Kit, type V } from '@/geometry/kit'
import { rng } from '@/lib/math'
import { get } from '@/experience/state'
import { common } from '@/shaders/environment'
import { cityCinema } from './CityCinema'
import { cityMaterials } from './CityMaterials'
import { cityDetails } from './CityDetails'
import { cityArchitecture } from './CityArchitecture'
import { cityLabOrigin, labApproach, labConcrete } from './LabApproach'
import { cityFacadeMaterial } from './CityFacades'

const PI = Math.PI
const palette: V[] = [
  [0.06, 0.72, 0.88],
  [0.9, 0.035, 0.32],
  [0.31, 0.12, 0.95],
  [1, 0.24, 0.045],
  [0.06, 0.85, 0.57],
]

export function city(k: Kit) {
  const random = rng(2097),
    dummy = new T.Object3D()
  k.assetsReady = false
  const assets = loadCityAssets(
    (t) => {
      k.trackTexture(t)
    },
    k.maxAnisotropy,
    () => {
      k.assetsReady = true
    },
  )
  const surfaces = cityMaterials(k, assets)
  const concrete = surfaces.concreteDetail(
    new T.MeshStandardMaterial({
      color: 0xb0b4b8,
      roughness: 0.74,
      metalness: 0.04,
    }),
  )
  const steel = new T.MeshStandardMaterial({ color: 0x39434b, roughness: 0.46, metalness: 0.5 })
  const dark = new T.MeshStandardMaterial({ color: 0x1a232b, roughness: 0.69, metalness: 0.2 })
  const glass = new T.MeshStandardMaterial({ color: 0x284653, roughness: 0.19, metalness: 0.38 })
  const lamps = [k.flat([0.06, 0.72, 0.88]), k.flat([1, 0.34, 0.075]), k.flat([0.85, 0.055, 0.29])]
  const hemi = new T.HemisphereLight(0x1b2d45, 0x1a0d08, 2.1)
  const moon = new T.DirectionalLight(0xabcce4, 2.6)
  moon.position.set(-22, 46, 34)
  k.root.add(hemi, moon)
  const fireLights: T.PointLight[] = []
  for (const [p, color, power, reach] of [
    [[-27, 3, 8], 0xff6a1a, 95, 13],
    [[-16, 4, 3], 0xff6a1a, 100, 14],
    [[-22, 12, -5], 0xff6a1a, 115, 16],
    [[-35, 7, 14], 0xff6a1a, 100, 15],
    [[-8, 5, 16], 0xff2777, 140, 22],
    [[12, 8, 2], 0x25bada, 160, 24],
  ] as [V, number, number, number][]) {
    const light = new T.PointLight(color, power, reach, 2)
    light.position.set(...p)
    k.root.add(light)
    if (color === 0xff6a1a) {
      light.userData.power = power
      fireLights.push(light)
    }
  }
  k.ticks.push((time) =>
    fireLights.forEach((light, i) => {
      light.intensity =
        light.userData.power *
        (0.88 + 0.075 * Math.sin(time * (7.3 + i) + i * 2) + 0.045 * Math.sin(time * 13.7 + i))
    }),
  )
  const sky = k.shader(
    common +
      `
    void main() {
      vec3 d=normalize(p-cameraPosition);
      float horizon=exp(-abs(d.y+.075)*7.);
      vec2 q=vec2(atan(d.z,d.x)*.62,d.y*1.9);
      float a=cloud(q*1.6+vec2(time*.0004,0.)).r;
      float b=cloud(q*4.8+vec2(a*.18,0.)).r;
      float clouds=smoothstep(.36,.66,a*.66+b*.34);
      vec3 col=mix(vec3(.008,.019,.033),vec3(.025,.075,.102),horizon);
      col+=vec3(.019,.045,.061)*clouds*(.35+.65*horizon);
      col+=vec3(.053,.017,.046)*horizon*pow(max(0.,sin(q.x*8.+1.)),8.);
      if(daylight>.5) col=mix(vec3(.54,.62,.65),col,.36);
      gl_FragColor=vec4(col,1.);
    }`,
  )
  sky.side = T.BackSide
  sky.depthWrite = false
  const skyShell = k.mesh(
    k.geometry('city-sky', () => new T.SphereGeometry(155, 48, 28)),
    sky,
    [0, 0, 0],
    [1, 1, 1],
  )
  skyShell.renderOrder = -10
  // A distant atmospheric matte extends the skyline behind the modeled district.
  const skyline = assets.skyline
  const matte = k.shader(
    common +
      `
    uniform sampler2D skyline;
    void main() {
      vec3 col = texture2D(skyline, st).rgb;
      float edge = smoothstep(0., .12, st.x) * (1. - smoothstep(.88, 1., st.x));
      edge *= smoothstep(0., .32, st.y) * (1. - smoothstep(.87, 1., st.y));
      gl_FragColor = vec4(col, edge * .86);
    }
  `,
    { skyline: { value: skyline } },
  )
  matte.transparent = true
  matte.depthWrite = false
  k.plane([-42, 22, -123], 242, 136, matte)

  type Tower = {
    x: number
    z: number
    w: number
    d: number
    h: number
    style: number
    phase: number
    motion: number
  }
  const towers: Tower[] = []
  const tower = (x: number, z: number, w: number, d: number, h: number, style: number, move = 0.3) => {
    const phase = random() * PI * 2
    if (x === -22 && z === -33) return
    towers.push({ x, z, w, d, h, style, phase, motion: move })
  }
  // Layered skyline. The open corridor at x=-22 is reserved for the descent.
  for (const z of [-49, -35, -21, -5, 10]) {
    for (let x = -57; x <= 45; x += 10.5) {
      if (x > -35 && x < -10 && z > -30) continue
      if (
        [
          [-4, -30],
          [22, -40],
          [-44, -34],
          [7, -48],
          [-33, -48],
        ].some(([hx, hz]) => Math.abs(x - hx!) < 8 && Math.abs(z - hz!) < 9)
      )
        continue
      const w = 6 + random() * 3,
        d = 6.4 + random() * 2.8
      const height = z === 10 ? 5 + random() * 7 : z === -5 ? 8 + random() * 11 : 11 + random() * 16
      tower(
        x + (random() - 0.5) * 0.6,
        z + (random() - 0.5) * 0.7,
        w,
        d,
        height,
        Math.floor(random() * 3),
        random() * 0.6,
      )
    }
  }
  tower(-4, -30, 9, 8, 28, 0, 0)
  tower(22, -40, 10, 8, 35, 2, 0)
  tower(-44, -34, 9, 8, 31, 1, 0)
  tower(7, -48, 10, 8, 32, 0, 0)
  tower(-33, -48, 8, 8, 30, 2, 0)
  tower(-28.1, 5, 5.5, 10, 41, 0, 0)
  tower(-15.8, 5, 5.5, 10, 39, 2, 0)
  tower(-32, -8, 7, 10, 17, 1, 0.45)
  tower(-12, -8, 6, 10, 15, 0, 0.4)
  tower(-22, -33, 10, 10, 24, 2, 0.25)
  const bodies: T.InstancedMesh[] = []
  const box = new T.BoxGeometry()
  for (let s = 0; s < 3; s++) {
    const m = new T.InstancedMesh(
      box,
      cityFacadeMaterial(assets, s),
      towers.filter((b) => b.style === s).length,
    )
    m.frustumCulled = false
    bodies.push(m)
    k.root.add(m)
  }
  type Piece = { tower: number; x: number; y: number; z: number; scale: V; kind: number }
  const pieces: Piece[] = []
  for (let i = 0; i < towers.length; i++) {
    const b = towers[i]!
    const add = (x: number, y: number, z: number, scale: V, kind = 0) =>
      pieces.push({ tower: i, x, y, z, scale, kind })
    add(0, 0.015, 0, [b.w + 0.7, 0.46, b.d + 0.7], 1)
    const floors = Math.floor(b.h / (2.4 + (i % 2) * 0.2))
    for (let j = 1; j <= floors; j++)
      add(0, j / floors, 0, [b.w + 0.25 + (i % 3) * 0.13, 0.14 + (i % 2) * 0.08, b.d + 0.26])
    for (const side of [-1, 1]) {
      add(side * 0.48, 0.5, 0.5, [0.24, b.h, 0.3])
      add(side * 0.5, 0.5, -0.38, [0.3, b.h, 0.29])
      add(side * 0.5, 0.5, 0.38, [0.3, b.h, 0.29])
    }
    add(0, 1.018, 0, [b.w + 0.48, 0.38, b.d + 0.48])
    add(-0.18, 1.07, -0.13, [b.w * 0.42, 1.5, b.d * 0.49], 1)
    add(0.29, 1.055, -0.19, [b.w * 0.18, 0.9, b.d * 0.27], 2)
    if (i % 3 === 0) add(0.3, 1.14, -0.22, [0.09, 2.7, 0.09], 2)
  }
  // Projecting occupied volumes break up the skyline at several heights.
  // Each overlaps its parent core; the slabs make the cantilevers legible.
  type Bay = { tower: number; style: number; dx: number; dy: number; dz: number; size: V }
  const bays: Bay[] = []
  for (let i = 0; i < towers.length; i++) {
    const b = towers[i]!
    if (b.h < 12 || (b.z === 5 && b.h > 38)) continue
    const levels = i % 3 === 0 ? [0.72, 0.94] : [0.72]
    for (let j = 0; j < levels.length; j++) {
      const dy = levels[j]!,
        dx = (i % 2 ? 1 : -1) * b.w * (j ? -0.1 : 0.13)
      const dz = b.d * 0.42
      const size: V = [b.w * (1.08 + (i % 3) * 0.09), Math.min(3.1, b.h * 0.15), b.d * 0.58]
      bays.push({ tower: i, style: b.style, dx, dy, dz, size })
    }
  }
  const bayMeshes = bodies.map((body, s) => {
    const mesh = new T.InstancedMesh(box, body.material, bays.filter((b) => b.style === s).length)
    mesh.frustumCulled = false
    k.root.add(mesh)
    return mesh
  })
  const bayCaps = new T.InstancedMesh(box, concrete, bays.length * 2)
  bayCaps.frustumCulled = false
  k.root.add(bayCaps)
  const haunches = new T.InstancedMesh(
    k.geometry('city-cantilever-haunch', () =>
      new T.CylinderGeometry(1, 0.36, 1, 4).rotateY(Math.PI / 4),
    ),
    concrete,
    bays.length * 2,
  )
  haunches.frustumCulled = false
  k.root.add(haunches)
  const pieceMats = [concrete, dark, steel]
  const structures = pieceMats.map((m, kind) => {
    const obj = new T.InstancedMesh(box, m, pieces.filter((p) => p.kind === kind).length)
    obj.frustumCulled = false
    k.root.add(obj)
    return obj
  })
  function put(
    mesh: T.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    yaw = 0,
    tilt = 0,
  ) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(0, yaw, tilt)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  const signs: { group: T.Group; index: number; side: number }[] = []
  const signMats = citySignMaterials(k, assets)
  for (let i = 0; i < towers.length - 5; i += 3) {
    const g = k.group([0, 0, 0])
    k.box([0, 0, 0], [1.48, 4.15, 0.22], dark, g)
    k.plane([0, 0, 0.121], 1.37, 4.03, signMats[i % 2 ? 0 : 3]!, g)
    signs.push({ group: g, index: i, side: 0 })
  }
  for (const side of [-1, 1]) {
    const index = towers.length - (side < 0 ? 5 : 4)
    const g = k.group([0, 0, 0])
    k.box([0, 0, 0], [1.7, 5, 0.18], dark, g)
    k.plane([0, 0, 0.1], 1.6, 4.9, signMats[side < 0 ? 0 : 3]!, g)
    g.rotation.y = (-side * PI) / 2
    signs.push({ group: g, index, side })
  }
  for (let i = 1; i < towers.length - 5; i += 7) {
    const g = k.group([0, 0, 0])
    k.box([0, 0, 0], [4.4, 3.3, 0.22], steel, g)
    k.plane([0, 0, 0.12], 4.25, 3.14, signMats[i % 2 ? 1 : 2]!, g)
    signs.push({ group: g, index: i, side: 2 })
  }

  // Illuminated architectural signs on the two canyon towers.
  for (const [x, y, z, style] of [
    [-28.1, 13, 10.15, 1],
    [-15.8, 11, 10.15, 3],
  ] as [number, number, number, number][]) {
    k.box([x, y, z], [2.1, 6.5, 0.28], dark)
    k.plane([x, y, z + 0.15], 1.94, 6.3, signMats[style === 1 ? 0 : 3]!)
    k.glow([x, y, z + 0.18], 4.6, 9, 0.1, palette[style]!)
  }
  k.box([-4, 19, -25.8], [7.1, 3.2, 0.28], steel)
  k.plane([-4, 19, -25.64], 6.9, 3.02, signMats[2]!)
  k.glow([-4, 19, -25.6], 10, 5, 0.08, palette[1]!)

  // Elevated concrete transit deck and its structural supports.
  const decks: [V, V][] = [
    [
      [-3, 4.6, 17.5],
      [33, 0.48, 1.7],
    ],
    [
      [24, 6.1, 15.1],
      [20, 0.55, 1.8],
    ],
    [
      [-36, 5.3, 13],
      [16, 0.55, 2],
    ],
    [
      [8, 8.5, -12],
      [24, 0.48, 1.8],
    ],
    [
      [-22, 18.7, 1.8],
      [13, 0.65, 2.4],
    ],
    [
      [-22, 11.8, -0.7],
      [13, 0.45, 1.4],
    ],
  ]
  k.boxes(decks, concrete)
  const deckLamps: [V, V][] = []
  for (const [p, s] of decks) {
    for (let x = -s[0] / 2 + 1; x < s[0] / 2 - 0.5; x += 2.8)
      deckLamps.push([
        [p[0] + x, p[1] - 0.18, p[2] + s[2] / 2 + 0.015],
        [0.44, 0.035, 0.04],
      ])
  }
  k.boxes(deckLamps, lamps[1]!)
  for (const x of [-40, -34, -12, -5, 3, 11, 19, 29]) {
    const z = x < -20 ? 13 : x > 15 ? 15.1 : 17.5,
      h = x < -20 ? 5.3 : x > 15 ? 6.1 : 4.6
    k.box([x, h / 2, z], [0.5, h, 0.85], concrete)
    const brace = k.box([x + 0.6, h - 1, z], [0.24, 2.4, 0.65], steel)
    brace.rotation.z = -0.58
  }
  // Pavement, kerbs, road markings and lamp posts.
  const kerbs: [V, V][] = [],
    marks: [V, V][] = []
  for (const z of [12.6, 16.5, -8.5, -25]) {
    for (let x = -52; x < 43; x += 4) {
      if (z === 12.6 && x > -32 && x < -13) continue
      kerbs.push([
        [x, 0.1, z],
        [3.92, 0.2, 0.32],
      ])
      marks.push([
        [x, 0.004, z + 0.7],
        [1.3, 0.012, 0.045],
      ])
    }
  }
  k.boxes(kerbs, concrete)
  k.boxes(marks, new T.MeshStandardMaterial({ color: 0xaab2ae, roughness: 0.65 }))
  for (let x = -44; x <= 36; x += 8) {
    k.tube([x, 1.8, 16.8], 0.055, 3.6, steel, k.root, 10)
    k.box([x + 0.37, 3.58, 16.8], [0.8, 0.11, 0.25], steel)
    k.box([x + 0.4, 3.51, 16.8], [0.65, 0.035, 0.2], lamps[1]!)
  }
  const passage = k.group(cityLabOrigin)
  labApproach(k, labConcrete(k, cityLabOrigin), passage)

  // Soft, broken reflections on the wet road beneath the signage.
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Cannot create street reflection')
  const gradient = ctx.createRadialGradient(64, 128, 1, 64, 128, 115)
  gradient.addColorStop(0, 'rgba(255,255,255,.8)')
  gradient.addColorStop(0.32, 'rgba(255,255,255,.28)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 256)
  ctx.globalCompositeOperation = 'destination-out'
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = 'rgba(0,0,0,' + random() * 0.62 + ')'
    ctx.fillRect(0, y, 128, 1 + random() * 2)
  }
  const reflectionMap = k.trackTexture(new T.CanvasTexture(canvas))
  const refl = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: reflectionMap,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    36,
  )
  const m = new T.Matrix4(),
    q = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0))
  for (let i = 0; i < 36; i++) {
    m.compose(
      new T.Vector3(-48 + random() * 88, 0.016, 18 - random() * 50),
      q,
      new T.Vector3(1.1 + random() * 2.4, 3 + random() * 6, 1),
    )
    refl.setMatrixAt(i, m)
    refl.setColorAt(i, new T.Color(...palette[i % 5]!))
  }
  k.root.add(refl)
  // Soft contact shadows anchor the towers to the street.
  const shadeCanvas = document.createElement('canvas')
  shadeCanvas.width = shadeCanvas.height = 128
  const shadeCtx = shadeCanvas.getContext('2d')
  if (!shadeCtx) throw new Error('Cannot create contact shade')
  const shadeGradient = shadeCtx.createRadialGradient(64, 64, 28, 64, 64, 64)
  shadeGradient.addColorStop(0, 'rgba(0,0,0,.86)')
  shadeGradient.addColorStop(0.62, 'rgba(0,0,0,.58)')
  shadeGradient.addColorStop(1, 'rgba(0,0,0,0)')
  shadeCtx.fillStyle = shadeGradient
  shadeCtx.fillRect(0, 0, 128, 128)
  const shadeMap = k.trackTexture(new T.CanvasTexture(shadeCanvas))
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: shadeMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    }),
    towers.length,
  )
  const sq = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0))
  const sm = new T.Matrix4()
  towers.forEach((b, i) => {
    sm.compose(new T.Vector3(b.x, 0.005, b.z), sq, new T.Vector3(b.w * 1.5, b.d * 1.5, 1))
    shade.setMatrixAt(i, sm)
  })
  k.root.add(shade)

  const carGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.22)
  const carCount = 28
  const cars = new T.InstancedMesh(carGeo, steel, carCount)
  const cabins = new T.InstancedMesh(carGeo, glass, carCount)
  const headlights = new T.InstancedMesh(box, lamps[1]!, carCount)
  const tail = new T.InstancedMesh(box, lamps[2]!, carCount)
  const wheels = new T.InstancedMesh(
    k.geometry('city-wheel', () => new T.CylinderGeometry(1, 1, 1, 12).rotateX(PI / 2)),
    dark,
    carCount * 4,
  )
  const pedestrianCount = 30
  const personPlane = k.geometry('city-person-sprite', () => new T.PlaneGeometry(1, 1, 1, 10))
  const people = [0, 1, 2].map((style) => {
    const mask = [assets.person0, assets.person1, assets.person2][style]!
    const box = (
      [
        [423, 365, 112, 292],
        [576, 375, 74, 199],
        [687, 378, 75, 202],
      ] as const
    )[style]!
    const material = new T.MeshBasicMaterial({
      map: photoCrop(k, assets.crowd, box),
      color: 0xaeb9c2,
      alphaTest: 0.36,
      side: T.DoubleSide,
    })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cityWalkTime = k.shared.time
      shader.vertexShader = 'uniform float cityWalkTime;\n' + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float walk = sin(cityWalkTime * 4.2 + instanceMatrix[3].x * .9);
        transformed.x += (1. - smoothstep(.0, .68, uv.y)) * walk * .035;
      `,
      )
    }
    photoCutout(material, mask)
    material.customProgramCacheKey = () => 'city-walk-photo-sprite'
    const mesh = new T.InstancedMesh(personPlane, material, pedestrianCount / 3)
    mesh.frustumCulled = false
    k.root.add(mesh)
    return mesh
  })
  for (const o of [cars, cabins, headlights, tail, wheels]) {
    o.frustumCulled = false
    k.root.add(o)
  }
  // Supplied aircraft silhouettes travel at different depths through the district.
  const ships = [assets.ship0, assets.ship1].map((map, i) => {
    const box = i ? ([126, 345, 795, 365] as const) : ([440, 60, 790, 375] as const)
    const mat = photoCutout(
      new T.MeshBasicMaterial({
        map: photoCrop(k, assets.aircraft, box),
        color: 0xc1ccd5,
        alphaTest: 0.32,
        side: T.DoubleSide,
      }),
      map,
    )
    const mesh = new T.InstancedMesh(
      k.geometry('city-aircraft-plane', () => new T.PlaneGeometry()),
      mat,
      i ? 4 : 5,
    )
    mesh.frustumCulled = false
    k.root.add(mesh)
    return mesh
  })
  cityLandmarks(k, concrete, steel, assets)
  cityCinema(k, assets)
  cityDetails(k, concrete, steel, assets)
  cityArchitecture(
    k,
    concrete,
    steel,
    bodies.map((b) => b.material as T.MeshStandardMaterial),
    assets,
  )
  // Telescoping cores keep rising towers anchored to the ground.
  k.boxes(
    towers
      .filter((b) => b.motion > 0)
      .map(
        (b) =>
          [
            [b.x, 0, b.z],
            [b.w * 0.56, 13, b.d * 0.56],
          ] as [V, V],
      ),
    steel,
  )
  const bodyIndex = [0, 0, 0],
    pieceIndex = [0, 0, 0],
    bayIndex = [0, 0, 0]
  const transforms = towers.map(() => ({ x: 0, y: 0, h: 0 }))
  k.ticks.push((time, _dt, offset) => {
    const t = get().reduced || get().still ? 0 : time + Math.max(0, offset) * 28
    bodyIndex.fill(0)
    pieceIndex.fill(0)
    bayIndex.fill(0)
    for (let i = 0; i < towers.length; i++) {
      const b = towers[i]!
      const wave = Math.sin(t * (0.045 + b.motion * 0.035) + b.phase)
      const x = b.x + Math.sin(t * 0.035 + b.phase) * b.motion * 0.18
      const y = b.motion === 0 ? 0 : wave * (2.4 + b.motion * 7)
      const h = b.h
      transforms[i]!.x = x
      transforms[i]!.y = y
      transforms[i]!.h = h
      put(bodies[b.style]!, bodyIndex[b.style]++, x, y + h / 2, b.z, b.w, h, b.d)
    }
    for (let i = 0; i < bays.length; i++) {
      const bay = bays[i]!,
        b = towers[bay.tower]!,
        a = transforms[bay.tower]!
      // A few occupied volumes slowly pivot around their connection to the core.
      const tilt = bay.tower % 5 === 0 ? Math.sin(t * 0.11 + b.phase) * 0.085 : 0
      const x = a.x + bay.dx,
        y = a.y + a.h * bay.dy,
        z = b.z + bay.dz
      put(bayMeshes[bay.style]!, bayIndex[bay.style]++, x, y, z, ...bay.size, 0, tilt)
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1,
          d = (side * bay.size[1]) / 2
        put(
          bayCaps,
          i * 2 + j,
          x - Math.sin(tilt) * d,
          y + Math.cos(tilt) * d,
          z,
          bay.size[0] + 0.32,
          0.25,
          bay.size[2] + 0.26,
          0,
          tilt,
        )
        put(
          haunches,
          i * 2 + j,
          x + side * bay.size[0] * 0.29,
          y - bay.size[1] / 2 - 0.67,
          z - bay.size[2] * 0.12,
          0.45,
          1.3,
          bay.size[2] * 0.41,
          0,
          tilt,
        )
      }
    }
    for (const p of pieces) {
      const b = towers[p.tower]!,
        a = transforms[p.tower]!
      put(
        structures[p.kind]!,
        pieceIndex[p.kind]++,
        a.x + p.x * b.w,
        a.y + p.y * a.h,
        b.z + p.z * b.d,
        ...p.scale,
      )
    }
    for (const s of signs) {
      const b = towers[s.index]!,
        a = transforms[s.index]!
      if (s.side === 2) s.group.position.set(a.x, a.y + a.h * 0.82, b.z + b.d / 2 + 0.4)
      else if (s.side) s.group.position.set(a.x + s.side * (b.w / 2 + 0.34), a.y + a.h * 0.47, b.z)
      else s.group.position.set(a.x + b.w * 0.12, a.y + a.h * 0.54, b.z + b.d / 2 + 0.34)
    }
    for (const m of [...bodies, ...bayMeshes, ...structures, bayCaps, haunches])
      m.instanceMatrix.needsUpdate = true
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 13.37 + t * (2.4 + (i % 4) * 0.35) * dir + 1000) % 100) - 50
      const z = [15, 18, -27, -42][i % 4]! + (i % 2 ? 0.6 : -0.6)
      const yaw = dir > 0 ? 0 : PI
      put(cars, i, x, 0.43, z, 1.48, 0.43, 0.64, yaw)
      put(cabins, i, x - dir * 0.08, 0.73, z, 0.74, 0.29, 0.52, yaw)
      put(headlights, i, x + dir * 0.75, 0.43, z, 0.045, 0.12, 0.5)
      put(tail, i, x - dir * 0.75, 0.43, z, 0.045, 0.1, 0.5)
      for (let j = 0; j < 4; j++)
        put(
          wheels,
          i * 4 + j,
          x + (j < 2 ? -0.46 : 0.46),
          0.24,
          z + (j % 2 ? 0.32 : -0.32),
          0.19,
          0.19,
          0.12,
        )
    }
    for (let i = 0; i < pedestrianCount; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 3.71 + t * 0.68 * dir + 1000) % 85) - 43
      const z = [16.5, 12.6, -8.5, -25][i % 4]! + (i % 3) * 0.11
      const height = 1.58 + (i % 5) * 0.035
      const bob = Math.abs(Math.sin(t * 4 + i * 1.7)) * 0.014
      put(
        people[i % 3]!,
        Math.floor(i / 3),
        x,
        height / 2 + bob,
        z,
        height * 0.375,
        height,
        1,
        dir * 0.32,
      )
    }
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 19.3 + t * (3.5 + (i % 3)) * dir + 1000) % 110) - 55
      const y = 12 + (i % 4) * 3 + Math.sin(t * 0.7 + i) * 0.3,
        z = -4 - (i % 5) * 7
      const width = i % 2 ? 2.5 : 4.1
      put(
        ships[i % 2]!,
        Math.floor(i / 2),
        x,
        y,
        z,
        width,
        width * (i % 2 ? 365 / 795 : 375 / 790),
        1,
        dir > 0 ? 0 : PI,
      )
    }
    for (const m of [cars, cabins, headlights, tail, wheels, ...people, ...ships])
      m.instanceMatrix.needsUpdate = true
  })
}

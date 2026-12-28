import { cityLandmarks } from './CityLandmarks'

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
import { cityFacadeMaterial } from './CityFacades'

const PI = Math.PI
const palette: V[] = [[.06,.72,.88],[.9,.035,.32],[.31,.12,.95],[1,.24,.045],[.06,.85,.57]]

// Stroke paths in a ten unit square keep the signs readable without system fonts.
const glyphs: Record<string, number[][]> = {
  '東': [[1,2,9,2],[2,3,8,3,8,6,2,6,2,3],[2,4.5,8,4.5],[5,1,5,9],[4.8,6,1,9],[5.2,6,9,9]],
  '京': [[5,1,6,2],[1,2.6,9,2.6],[2.5,3.6,7.5,3.6,7.5,6,2.5,6,2.5,3.6],[5,6,5,9,4,9],[3.5,7,1.5,9],[6.6,7,8.8,9]],
  '夜': [[4.5,1,5.5,2],[1,2.8,9,2.8],[4.2,3,2,6,1,7],[5,3.5,4,5,8,5,7,7.5,4,9],[4.8,5.5,7,8,9,9]],
  '市': [[5,1,5.8,2.2],[1,3,9,3],[2,4.2,8,4.2,8,7.7,7,7.7],[2,4.2,2,8],[5,3,5,9]],
  '光': [[5,1,5,5],[2,2,3.5,4],[8,2,6.5,4],[1,5,9,5],[4,5,3.5,7.5,1.5,9],[6,5,6,8.5,8.5,8.5,9,7.5]],
  '電': [[2,1.5,8,1.5],[1,3,9,3,9,5],[1,3,1,5],[5,1.5,5,5],[2,4,4,4],[6,4,8,4],[2,5.5,8,5.5,8,8,2,8,2,5.5],[2,6.7,8,6.7],[5,5.5,5,9,8.5,9,9,8.2]],
  '未': [[2,3,8,3],[1,5,9,5],[5,1,5,9],[4.8,5,1.5,9],[5.2,5,8.8,9]],
  '来': [[1,2.5,9,2.5],[5,1,5,9],[2,3,3.5,4.5],[8,3,6.5,4.5],[1,5.5,9,5.5],[4.8,5.5,1,9],[5.2,5.5,9,9]],
  '都': [[1,2,5.5,2],[3,1,3,4],[1,4,6,4],[5.5,1,1,6],[2,5.5,5.5,5.5,5.5,9,2,9,2,5.5],[2,7.2,5.5,7.2],[7,1.5,9,1.5,7.8,4,9,6,8,7],[7,1.5,7,9]],
}

function signTexture(label: string, caption: string, rgb: V) {
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create city sign texture')
  const color = 'rgb(' + rgb.map((v) => Math.round(v * 255)).join(',') + ')'
  ctx.fillStyle = '#090e19'
  ctx.fillRect(0, 0, 192, 512)
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, 176, 496)
  ctx.globalAlpha = 0.34
  for (let y = 20; y < 500; y += 7) ctx.fillRect(12, y, 168, 1)
  ctx.globalAlpha = 1
  const chars = [...label]
  chars.forEach((char, index) => {
    const paths = glyphs[char]
    if (!paths) return
    ctx.save()
    ctx.translate(28, 32 + index * 177)
    ctx.scale(13.5, 13.5)
    ctx.lineWidth = 0.47
    ctx.lineCap = 'square'
    ctx.lineJoin = 'round'
    ctx.shadowColor = color
    ctx.shadowBlur = 5
    for (const path of paths) {
      ctx.beginPath()
      ctx.moveTo(path[0]!, path[1]!)
      for (let j = 2; j < path.length; j += 2) ctx.lineTo(path[j]!, path[j + 1]!)
      ctx.stroke()
    }
    ctx.restore()
  })
  ctx.fillStyle = color
  ctx.font = 'bold 19px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(caption, 96, 481, 155)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 2
  return texture
}

function billboardTexture(label: string, caption: string, rgb: V) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create city billboard texture')
  const color = 'rgb(' + rgb.map((v) => Math.round(v * 255)).join(',') + ')'
  ctx.fillStyle = '#101328'
  ctx.fillRect(0, 0, 512, 192)
  ctx.fillStyle = color
  ctx.fillRect(8, 8, 496, 3)
  ctx.fillRect(8, 181, 496, 3)
  ctx.save()
  ctx.translate(18, 26)
  for (const char of label) {
    ctx.save()
    ctx.scale(7.3, 7.3)
    ctx.lineWidth = .52
    ctx.strokeStyle = color
    for (const path of glyphs[char] ?? []) {
      ctx.beginPath()
      ctx.moveTo(path[0]!, path[1]!)
      for (let i = 2; i < path.length; i += 2) ctx.lineTo(path[i]!, path[i + 1]!)
      ctx.stroke()
    }
    ctx.restore()
    ctx.translate(77, 0)
  }
  ctx.restore()
  ctx.fillStyle = color
  ctx.font = 'bold 32px monospace'
  ctx.fillText(caption, 183, 78, 307)
  ctx.font = '14px monospace'
  ctx.fillText('STRATA / TRANSIT NETWORK', 183, 107, 307)
  for (let i = 0; i < 19; i++) {
    ctx.globalAlpha = .26 + (i % 4) * .15
    ctx.fillRect(183 + i * 15, 130, 7 + i % 3 * 2, 22)
  }
  ctx.globalAlpha = .2
  for (let y = 14; y < 180; y += 5) ctx.fillRect(12, y, 488, 1)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function mazeWalls(): [V, V][] {
  const random = rng(405)
  const n = 7, cell = 2.4, visited = new Set<number>()
  const walls = new Set<string>()
  const edge = (a: number, b: number) => Math.min(a, b) + ':' + Math.max(a, b)
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const a = z * n + x
      if (x < n - 1) walls.add(edge(a, a + 1))
      if (z < n - 1) walls.add(edge(a, a + n))
    }
  const stack = [3]
  visited.add(3)
  while (stack.length) {
    const a = stack[stack.length - 1]!
    const x = a % n, z = Math.floor(a / n)
    const next = [x > 0 ? a - 1 : -1, x < n - 1 ? a + 1 : -1,
      z > 0 ? a - n : -1, z < n - 1 ? a + n : -1].filter((b) => b >= 0 && !visited.has(b))
    if (!next.length) { stack.pop(); continue }
    const b = next[Math.floor(random() * next.length)]!
    walls.delete(edge(a, b))
    visited.add(b)
    stack.push(b)
  }
  // Keep the approach visible from the plaza before the first turn.
  for (let z = 0; z < 3; z++) walls.delete(edge(z * n + 3, (z + 1) * n + 3))
  const result: [V, V][] = []
  const left = -22 - n * cell / 2, front = -5
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const a = z * n + x, cx = left + (x + .5) * cell, cz = front - (z + .5) * cell
      if (x < n - 1 && walls.has(edge(a, a + 1)))
        result.push([[cx + cell / 2, 1.05, cz], [.17, 2.1, cell + .05]])
      if (z < n - 1 && walls.has(edge(a, a + n)))
        result.push([[cx, 1.05, cz - cell / 2], [cell + .05, 2.1, .17]])
      if (x === 0) result.push([[cx - cell / 2, 1.05, cz], [.17, 2.1, cell + .05]])
      if (x === n - 1) result.push([[cx + cell / 2, 1.05, cz], [.17, 2.1, cell + .05]])
      if (z === n - 1) result.push([[cx, 1.05, cz - cell / 2], [cell + .05, 2.1, .17]])
      if (z === 0 && x !== 3) result.push([[cx, 1.05, cz + cell / 2], [cell + .05, 2.1, .17]])
    }
  return result
}


export function city(k: Kit) {
  const random = rng(2097), dummy = new T.Object3D()
  const surfaces = cityMaterials(k)
  const concrete = surfaces.concreteDetail(new T.MeshStandardMaterial({
    color: 0x778088, roughness: .88, metalness: .04,
  }))
  const steel = new T.MeshStandardMaterial({ color: 0x39434b, roughness: .46, metalness: .5 })
  const dark = new T.MeshStandardMaterial({ color: 0x1a232b, roughness: .69, metalness: .2 })
  const glass = new T.MeshStandardMaterial({ color: 0x284653, roughness: .19, metalness: .38 })
  const lamps = [k.flat([.06,.72,.88]), k.flat([1,.34,.075]), k.flat([.85,.055,.29])]
  const hemi = new T.HemisphereLight(0xa1c9e5, 0x434051, 1.45)
  const moon = new T.DirectionalLight(0x93c7ef, 2.1)
  moon.position.set(-22, 46, -24)
  k.root.add(hemi, moon)
  for (const [p, color, power, reach] of [
    [[-22, 5, 8], 0x28c8eb, 145, 19], [[-27, 10, 3], 0xff7231, 130, 15],
    [[-8, 5, 16], 0xff2777, 190, 25], [[12, 8, 2], 0x25bada, 180, 25],
    [[-35, 7, 14], 0xff782b, 140, 19], [[-22, 3, -5], 0xff3676, 65, 10],
  ] as [V, number, number, number][]) {
    const light = new T.PointLight(color, power, reach, 2)
    light.position.set(...p)
    k.root.add(light)
  }
  const sky = k.shader(common + `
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
    }`)
  sky.side = T.BackSide
  sky.depthWrite = false
  const skyShell = k.mesh(k.geometry('city-sky', () => new T.SphereGeometry(155, 48, 28)), sky, [0, 0, 0], [1, 1, 1])
  skyShell.renderOrder = -10
  // A distant atmospheric matte extends the skyline behind the modeled district.
  const skyline = k.trackTexture(new T.TextureLoader().load('/images/city/skyline.webp'))
  skyline.colorSpace = T.SRGBColorSpace
  const matte = k.shader(common + `
    uniform sampler2D skyline;
    void main() {
      vec3 col = texture2D(skyline, st).rgb;
      float edge = smoothstep(0., .12, st.x) * (1. - smoothstep(.88, 1., st.x));
      edge *= smoothstep(0., .32, st.y) * (1. - smoothstep(.87, 1., st.y));
      gl_FragColor = vec4(col, edge * .86);
    }
  `, { skyline: { value: skyline } })
  matte.transparent = true
  matte.depthWrite = false
  k.plane([-42, 22, -123], 242, 136, matte)

  type Tower = { x: number; z: number; w: number; d: number; h: number; style: number; phase: number; motion: number }
  const towers: Tower[] = []
  const tower = (x: number, z: number, w: number, d: number, h: number, style: number, move = .3) =>
    towers.push({ x, z, w, d, h, style, phase: random() * PI * 2, motion: move })
  // Layered skyline. The open corridor at x=-22 is reserved for the descent.
  for (const z of [-49, -35, -21, -5, 10]) {
    for (let x = -57; x <= 45; x += 10.5) {
      if (x > -35 && x < -10 && z > -30) continue
      if ([[-4,-30],[22,-40],[-44,-34],[7,-48],[-33,-48]].some(([hx,hz]) => Math.abs(x-hx!) < 8 && Math.abs(z-hz!) < 9)) continue
      const w = 6 + random() * 3, d = 6.4 + random() * 2.8
      const height = z === 10 ? 5 + random() * 7 : z === -5 ? 8 + random() * 11 : 11 + random() * 16
      tower(x + (random() - .5) * .6, z + (random() - .5) * .7, w, d, height, Math.floor(random() * 3), random() * .6)
    }
  }
  tower(-4, -30, 9, 8, 28, 0, 0)
  tower(22, -40, 10, 8, 35, 2, 0)
  tower(-44, -34, 9, 8, 31, 1, 0)
  tower(7, -48, 10, 8, 32, 0, 0)
  tower(-33, -48, 8, 8, 30, 2, 0)
  tower(-28.1, 5, 5.5, 10, 41, 0, 0)
  tower(-15.8, 5, 5.5, 10, 39, 2, 0)
  tower(-32, -8, 7, 10, 17, 1, .45)
  tower(-12, -8, 6, 10, 15, 0, .4)
  tower(-22, -33, 10, 10, 24, 2, .25)
  const bodies: T.InstancedMesh[] = []
  const box = new T.BoxGeometry()
  for (let s = 0; s < 3; s++) {
    const m = new T.InstancedMesh(box, cityFacadeMaterial(k, s), towers.filter((b) => b.style === s).length)
    m.frustumCulled = false
    bodies.push(m)
    k.root.add(m)
  }
  type Piece = { tower: number; x: number; y: number; z: number; scale: V; kind: number }
  const pieces: Piece[] = []
  for (let i = 0; i < towers.length; i++) {
    const b = towers[i]!
    const add = (x: number, y: number, z: number, scale: V, kind = 0) => pieces.push({ tower: i, x, y, z, scale, kind })
    add(0, .015, 0, [b.w + .7, .46, b.d + .7], 1)
    const floors = Math.floor(b.h / (2.4 + (i % 2) * .2))
    for (let j = 1; j <= floors; j++)
      add(0, j / floors, 0, [b.w + .25 + (i % 3) * .13, .14 + (i % 2) * .08, b.d + .26])
    for (const side of [-1, 1]) {
      add(side * .48, .5, .5, [.24, b.h, .3])
      add(side * .5, .5, -.38, [.3, b.h, .29])
      add(side * .5, .5, .38, [.3, b.h, .29])
    }
    add(0, 1.018, 0, [b.w + .48, .38, b.d + .48])
    add(-.18, 1.07, -.13, [b.w * .42, 1.5, b.d * .49], 1)
    add(.29, 1.055, -.19, [b.w * .18, .9, b.d * .27], 2)
    if (i % 3 === 0) add(.3, 1.14, -.22, [.09, 2.7, .09], 2)
  }
  // Projecting occupied volumes break up the skyline at several heights.
  // Each overlaps its parent core; the slabs make the cantilevers legible.
  type Bay = { tower: number; style: number; dx: number; dy: number; dz: number; size: V }
  const bays: Bay[] = []
  for (let i = 0; i < towers.length; i++) {
    const b = towers[i]!
    if (b.h < 12 || (b.z === 5 && b.h > 38)) continue
    const levels = i % 3 === 0 ? [.72, .94] : [.72]
    for (let j = 0; j < levels.length; j++) {
      const dy = levels[j]!, dx = (i % 2 ? 1 : -1) * b.w * (j ? -.1 : .13)
      const dz = b.d * .42
      const size: V = [b.w * (1.08 + (i % 3) * .09), Math.min(3.1, b.h * .15), b.d * .58]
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
    k.geometry('city-cantilever-haunch', () => new T.CylinderGeometry(1, .36, 1, 4).rotateY(Math.PI/4)),
    concrete, bays.length * 2)
  haunches.frustumCulled = false
  k.root.add(haunches)
  const pieceMats = [concrete, dark, steel]
  const structures = pieceMats.map((m, kind) => {
    const obj = new T.InstancedMesh(box, m, pieces.filter((p) => p.kind === kind).length)
    obj.frustumCulled = false
    k.root.add(obj)
    return obj
  })
  function put(mesh: T.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0, tilt = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(0, yaw, tilt)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  const signs: { group: T.Group; index: number; side: number }[] = []
  const labels = [['東京','TOKYO 09'], ['夜市','NIGHT MARKET'], ['光電','LUX SYSTEMS'], ['未来','FUTURE LAB'], ['都市','METRO LINE']] as const
  const signMats = labels.map(([label, caption], i) =>
    new T.MeshBasicMaterial({ map: k.trackTexture(signTexture(label, caption, palette[i]!)) }))
  for (let i = 0; i < towers.length - 5; i += 3) {
    const g = k.group([0, 0, 0])
    k.box([0, 0, 0], [1.48, 4.15, .22], dark, g)
    k.plane([0, 0, .121], 1.37, 4.03, signMats[i % 5]!, g)
    signs.push({ group: g, index: i, side: 0 })
  }
  for (const side of [-1, 1]) {
    const index = towers.length - (side < 0 ? 5 : 4)
    const g = k.group([0, 0, 0])
    k.box([0, 0, 0], [1.7, 5, .18], dark, g)
    k.plane([0, 0, .1], 1.6, 4.9, signMats[side < 0 ? 1 : 3]!, g)
    g.rotation.y = -side * PI / 2
    signs.push({ group: g, index, side })
  }
  for (let i = 1; i < towers.length - 5; i += 7) {
    const g = k.group([0, 0, 0])
    const [label, caption] = labels[i % 5]!
    const map = k.trackTexture(billboardTexture(label, caption, palette[i % 5]!))
    k.box([0, 0, 0], [4.4, 1.8, .22], steel, g)
    k.plane([0, 0, .12], 4.25, 1.66, new T.MeshBasicMaterial({ map }), g)
    signs.push({ group: g, index: i, side: 2 })
  }

  // Illuminated architectural signs on the two canyon towers.
  for (const [x,y,z,style] of [[-28.1,13,10.15,1],[-15.8,11,10.15,3]] as [number,number,number,number][]) {
    k.box([x,y,z], [2.1,6.5,.28], dark)
    k.plane([x,y,z+.15], 1.94,6.3,signMats[style]!)
    k.glow([x,y,z+.18],4.6,9,.34,palette[style]!)
  }
  const heroMap = k.trackTexture(billboardTexture('未来','FUTURE LAB',palette[1]!))
  k.box([-4,19,-25.8],[7.1,3.2,.28],steel)
  k.plane([-4,19,-25.64],6.9,3.02,new T.MeshBasicMaterial({map:heroMap}))
  k.glow([-4,19,-25.6],10,5,.25,palette[1]!)

  // Elevated concrete transit deck and its structural supports.
  const decks: [V, V][] = [
    [[-3, 4.6, 17.5], [33, .48, 1.7]], [[24, 6.1, 15.1], [20, .55, 1.8]],
    [[-36, 5.3, 13], [16, .55, 2]], [[8, 8.5, -12], [24, .48, 1.8]],
    [[-22, 18.7, 1.8], [13, .65, 2.4]], [[-22, 11.8, -.7], [13, .45, 1.4]],
  ]
  k.boxes(decks, concrete)
  const deckLamps: [V,V][] = []
  for (const [p,s] of decks) {
    for (let x = -s[0]/2 + 1; x < s[0]/2 - .5; x += 2.8)
      deckLamps.push([[p[0]+x,p[1]-.18,p[2]+s[2]/2+.015],[.44,.035,.04]])
  }
  k.boxes(deckLamps, lamps[1]!)
  for (const x of [-40, -34, -12, -5, 3, 11, 19, 29]) {
    const z = x < -20 ? 13 : x > 15 ? 15.1 : 17.5, h = x < -20 ? 5.3 : x > 15 ? 6.1 : 4.6
    k.box([x, h / 2, z], [.5, h, .85], concrete)
    const brace = k.box([x + .6, h - 1, z], [.24, 2.4, .65], steel)
    brace.rotation.z = -.58
  }
  // Pavement, kerbs, road markings and lamp posts.
  const kerbs: [V, V][] = [], marks: [V, V][] = []
  for (const z of [12.6, 16.5, -8.5, -25]) {
    for (let x = -52; x < 43; x += 4) {
      if (z === 12.6 && x > -32 && x < -13) continue
      kerbs.push([[x, .1, z], [3.92, .2, .32]])
      marks.push([[x, .004, z + .7], [1.3, .012, .045]])
    }
  }
  k.boxes(kerbs, concrete)
  k.boxes(marks, new T.MeshStandardMaterial({ color: 0xaab2ae, roughness: .65 }))
  for (let x = -44; x <= 36; x += 8) {
    k.tube([x, 1.8, 16.8], .055, 3.6, steel, k.root, 10)
    k.box([x + .37, 3.58, 16.8], [.8, .11, .25], steel)
    k.box([x + .4, 3.51, 16.8], [.65, .035, .2], lamps[1]!)
  }
  const maze = mazeWalls()
  k.boxes(maze, concrete)
  k.box([-24.65, 1.85, -4.4], [.55, 3.7, .85], concrete)
  k.box([-19.35, 1.85, -4.4], [.55, 3.7, .85], concrete)
  k.box([-22, 3.65, -4.4], [5.85, .55, .85], concrete)
  k.box([-22, 3.34, -3.95], [4.7, .055, .05], lamps[2]!)
  k.glow([-22, 2.6, -3.7], 6, 4, .42, [.85, .06, .28])

  // Soft, broken reflections on the wet road beneath the signage.
  const canvas = document.createElement('canvas')
  canvas.width = 128; canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Cannot create street reflection')
  const gradient = ctx.createRadialGradient(64, 128, 1, 64, 128, 115)
  gradient.addColorStop(0, 'rgba(255,255,255,.8)')
  gradient.addColorStop(.32, 'rgba(255,255,255,.28)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 256)
  ctx.globalCompositeOperation = 'destination-out'
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = 'rgba(0,0,0,' + (random() * .62) + ')'
    ctx.fillRect(0, y, 128, 1 + random() * 2)
  }
  const reflectionMap = k.trackTexture(new T.CanvasTexture(canvas))
  const refl = new T.InstancedMesh(new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: reflectionMap, transparent: true, opacity: .38, depthWrite: false, blending: T.AdditiveBlending }), 36)
  const m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0))
  for (let i = 0; i < 36; i++) {
    m.compose(new T.Vector3(-48 + random() * 88, .016, 18 - random() * 50), q,
      new T.Vector3(1.1 + random() * 2.4, 3 + random() * 6, 1))
    refl.setMatrixAt(i, m)
    refl.setColorAt(i, new T.Color(...palette[i % 5]!))
  }
  k.root.add(refl)
  // Soft contact shadows anchor the towers to the street.
  const shadeCanvas = document.createElement('canvas')
  shadeCanvas.width = shadeCanvas.height = 128
  const shadeCtx = shadeCanvas.getContext('2d')
  if (!shadeCtx) throw new Error('Cannot create contact shade')
  const shadeGradient = shadeCtx.createRadialGradient(64,64,28,64,64,64)
  shadeGradient.addColorStop(0,'rgba(0,0,0,.86)')
  shadeGradient.addColorStop(.62,'rgba(0,0,0,.58)')
  shadeGradient.addColorStop(1,'rgba(0,0,0,0)')
  shadeCtx.fillStyle = shadeGradient
  shadeCtx.fillRect(0,0,128,128)
  const shadeMap = k.trackTexture(new T.CanvasTexture(shadeCanvas))
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({
    map: shadeMap, transparent: true, depthWrite: false, opacity: .8
  }), towers.length)
  const sq = new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0))
  const sm = new T.Matrix4()
  towers.forEach((b,i) => {
    sm.compose(new T.Vector3(b.x,.005,b.z),sq,new T.Vector3(b.w*1.5,b.d*1.5,1))
    shade.setMatrixAt(i,sm)
  })
  k.root.add(shade)

  const carGeo = new RoundedBoxGeometry(1, 1, 1, 3, .22)
  const carCount = 28
  const cars = new T.InstancedMesh(carGeo, steel, carCount)
  const cabins = new T.InstancedMesh(carGeo, glass, carCount)
  const headlights = new T.InstancedMesh(box, lamps[1]!, carCount)
  const tail = new T.InstancedMesh(box, lamps[2]!, carCount)
  const wheels = new T.InstancedMesh(k.geometry('city-wheel', () => new T.CylinderGeometry(1, 1, 1, 12).rotateX(PI / 2)), dark, carCount * 4)
  const pedestrianCount = 30
  const personPlane = k.geometry('city-person-sprite', () => new T.PlaneGeometry(1, 1, 1, 10))
  const people = [0,1,2].map((style) => {
    const map = k.trackTexture(new T.TextureLoader().load('/images/city/person-' + style + '.webp'))
    map.colorSpace = T.SRGBColorSpace
    const material = new T.MeshBasicMaterial({
      map, color: 0xaeb9c2, alphaTest: .36, side: T.DoubleSide,
    })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cityWalkTime = k.shared.time
      shader.vertexShader = 'uniform float cityWalkTime;\n' + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float walk = sin(cityWalkTime * 4.2 + instanceMatrix[3].x * .9);
        transformed.x += (1. - smoothstep(.0, .68, uv.y)) * walk * .035;
      `)
    }
    material.customProgramCacheKey = () => 'city-walk-sprite'
    const mesh = new T.InstancedMesh(personPlane, material, pedestrianCount / 3)
    mesh.frustumCulled = false
    k.root.add(mesh)
    return mesh
  })
  for (const o of [cars, cabins, headlights, tail, wheels]) {
    o.frustumCulled = false; k.root.add(o)
  }
  // Distant traffic has a different silhouette and speed from ground traffic.
  const ship = k.geometry('city-distant-ship', () => new T.ConeGeometry(1, 1, 5).rotateZ(-PI / 2))
  const ships = new T.InstancedMesh(ship, steel, 9)
  const shipLights = new T.InstancedMesh(box, lamps[0]!, 9)
  k.root.add(ships, shipLights)
  ships.frustumCulled = shipLights.frustumCulled = false
  cityLandmarks(k, concrete, steel)
  cityCinema(k)
  cityDetails(k, concrete, steel, glyphs)
  cityArchitecture(k, concrete, steel, bodies.map((b) => b.material as T.MeshStandardMaterial))
  // Telescoping cores keep rising towers anchored to the ground.
  k.boxes(towers.filter((b) => b.motion > 0).map((b) =>
    [[b.x, 0, b.z], [b.w * .56, 13, b.d * .56]] as [V, V]), steel)
  const bodyIndex = [0,0,0], pieceIndex = [0,0,0], bayIndex = [0,0,0]
  const transforms = towers.map(() => ({ x: 0, y: 0, h: 0 }))
  k.ticks.push((time) => {
    const t = get().reduced || get().still ? 0 : time
    bodyIndex.fill(0); pieceIndex.fill(0); bayIndex.fill(0)
    for (let i = 0; i < towers.length; i++) {
      const b = towers[i]!
      const wave = Math.sin(t * (.045 + b.motion * .035) + b.phase)
      const x = b.x + Math.sin(t * .035 + b.phase) * b.motion * .18
      const y = b.motion === 0 ? 0 : wave * (2.4 + b.motion * 7)
      const h = b.h
      transforms[i]!.x = x; transforms[i]!.y = y; transforms[i]!.h = h
      put(bodies[b.style]!, bodyIndex[b.style]++, x, y + h / 2, b.z, b.w, h, b.d)
    }
    for (let i = 0; i < bays.length; i++) {
      const bay = bays[i]!, b = towers[bay.tower]!, a = transforms[bay.tower]!
      // A few occupied volumes slowly pivot around their connection to the core.
      const tilt = bay.tower % 5 === 0 ? Math.sin(t * .11 + b.phase) * .085 : 0
      const x = a.x + bay.dx, y = a.y + a.h * bay.dy, z = b.z + bay.dz
      put(bayMeshes[bay.style]!, bayIndex[bay.style]++, x, y, z, ...bay.size, 0, tilt)
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1, d = side * bay.size[1] / 2
        put(bayCaps, i*2+j, x - Math.sin(tilt)*d, y + Math.cos(tilt)*d, z,
          bay.size[0]+.32, .25, bay.size[2]+.26, 0, tilt)
        put(haunches, i*2+j, x + side * bay.size[0] * .29, y - bay.size[1]/2 - .67,
          z - bay.size[2] * .12, .45, 1.3, bay.size[2] * .41, 0, tilt)
      }
    }
    for (const p of pieces) {
      const b = towers[p.tower]!, a = transforms[p.tower]!
      put(structures[p.kind]!, pieceIndex[p.kind]++, a.x + p.x * b.w, a.y + p.y * a.h,
        b.z + p.z * b.d, ...p.scale)
    }
    for (const s of signs) {
      const b = towers[s.index]!, a = transforms[s.index]!
      if (s.side === 2) s.group.position.set(a.x, a.y + a.h * .82, b.z + b.d / 2 + .24)
      else if (s.side) s.group.position.set(a.x + s.side * (b.w / 2 + .19), a.y + a.h * .47, b.z)
      else s.group.position.set(a.x + b.w * .12, a.y + a.h * .54, b.z + b.d / 2 + .22)
    }
    for (const m of [...bodies, ...bayMeshes, ...structures, bayCaps, haunches]) m.instanceMatrix.needsUpdate = true
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 13.37 + t * (2.4 + i % 4 * .35) * dir + 1000) % 100) - 50
      const z = [15, 18, -27, -42][i % 4]! + (i % 2 ? .6 : -.6)
      const yaw = dir > 0 ? 0 : PI
      put(cars, i, x, .43, z, 1.48, .43, .64, yaw)
      put(cabins, i, x - dir * .08, .73, z, .74, .29, .52, yaw)
      put(headlights, i, x + dir * .75, .43, z, .045, .12, .5)
      put(tail, i, x - dir * .75, .43, z, .045, .1, .5)
      for (let j = 0; j < 4; j++)
        put(wheels, i * 4 + j, x + (j < 2 ? -.46 : .46), .24, z + (j % 2 ? .32 : -.32), .19, .19, .12)
    }
    for (let i = 0; i < pedestrianCount; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 3.71 + t * .68 * dir + 1000) % 85) - 43
      const z = [16.5, 12.6, -8.5, -25][i % 4]! + (i % 3) * .11
      const height = 1.58 + (i % 5) * .035
      const bob = Math.abs(Math.sin(t * 4 + i * 1.7)) * .014
      put(people[i % 3]!, Math.floor(i/3), x, height/2+bob, z, height*.375, height, 1, dir * .32)
    }
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1
      const x = ((i * 19.3 + t * (3.5 + i % 3) * dir + 1000) % 110) - 55
      const y = 12 + i % 4 * 3 + Math.sin(t * .7 + i) * .3, z = -4 - i % 5 * 7
      put(ships, i, x, y, z, 2.1, .62, .53, dir > 0 ? 0 : PI)
      put(shipLights, i, x - dir * .95, y, z, .09, .09, .46)
    }
    for (const m of [cars, cabins, headlights, tail, wheels, ...people, ships, shipLights])
      m.instanceMatrix.needsUpdate = true
  })
}

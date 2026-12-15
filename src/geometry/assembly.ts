import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { type Kit, type V } from './kit'
import { motion } from '@/experience/state'

const PI = Math.PI
export const assemblyLayout = {
  center: 2.39,
  stations: 16,
  pitch: 3.28,
  sparkStations: [5, 6, 7, 8, 9],
} as const
const { stations, pitch } = assemblyLayout

// Build one casting per joint. Static geometry is baked in local coordinates so
// four instanced draws articulate both sides of the line, including the cables.
function casting(index: number) {
  const parts: T.BufferGeometry[] = []
  function insert(geometry: T.BufferGeometry, value: number, x: number, y: number, z: number) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.translate(x, y, z)
    g.deleteAttribute('uv')
    g.setAttribute(
      'finish',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(value), 1),
    )
    parts.push(g)
    if (g !== geometry) geometry.dispose()
  }
  function casing(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    paint: number,
  ) {
    insert(new RoundedBoxGeometry(w, h, d, 4, r), paint, x, y, z)
  }
  function shaft(x: number, y: number, z: number, r: number, h: number, v: number, cross = false) {
    const g = new T.CylinderGeometry(r, r, h, 32)
    if (cross) g.rotateX(PI * 0.5)
    insert(g, v, x, y, z)
  }
  function hose(xyz: V[], r: number, value: number) {
    const curve = new T.CatmullRomCurve3(xyz.map((v) => new T.Vector3(...v)))
    insert(new T.TubeGeometry(curve, 24, r, 8, false), value, 0, 0, 0)
  }
  if (index === 0) {
    casing(0, 0.26, 0, 1.63, 0.52, 1.46, 0.085, 0.2)
    shaft(0, 0.55, 0, 0.64, 0.19, 0.51)
    shaft(0, 0.71, 0, 0.55, 0.14, 0.12)
    shaft(0, 0.78, 0, 0.56, 0.038, 1.5)
    casing(0, 1.04, 0, 0.83, 0.57, 0.8, 0.17, 0.94)
  } else {
    const radius = index === 1 ? 0.44 : index === 2 ? 0.365 : 0.277
    const h = index === 1 ? 2.04 : 2.32
    const width = radius * 1.73
    shaft(0, 0, 0, radius, 0.81, 0.94, true)
    shaft(0, 0, 0, radius * 0.82, 0.85, 0.15, true)
    shaft(0, 0, 0, radius * 0.63, 0.87, 0.52, true)
    shaft(0, 0, 0, radius * 0.45, 0.91, 0.084, true)
    shaft(0, 0, 0, radius * 0.12, 0.92, 1.6, true)
    if (index !== 3) {
      casing(0, h * 0.48, 0, width, h, 0.73, 0.18, 0.99)
      casing(0, h * 0.53, 0.354, width * 0.63, h * 0.55, 0.055, 0.023, 0.66)
      casing(0, h * 0.53, -0.354, width * 0.63, h * 0.55, 0.055, 0.023, 0.66)
      shaft(width * 0.49, h * 0.54, 0, 0.117, h * 0.78, 0.13)
      shaft(width * 0.49, h * 0.48, 0, 0.077, h * 0.96, 0.82)
      shaft(-width * 0.49, h * 0.55, 0, 0.115, h * 0.66, 0.36)
      for (const side of [-1, 1]) {
        hose(
          [
            [-0.08, 0.04, side * 0.34],
            [-0.42, 0.28, side * 0.44],
            [-0.47, h * 0.69, side * 0.36],
            [-0.35, h * 0.96, side * 0.35],
            [0.065, h, side * 0.29],
          ],
          0.044,
          0.105,
        )
        casing(0.04, 0.48, side * 0.38, width * 0.38, 0.047, 0.046, 0.01, 0.2)
        casing(0.04, 0.57, side * 0.38, width * 0.38, 0.024, 0.046, 0.008, 1.42)
      }
    } else {
      shaft(0, 0.33, 0, 0.24, 0.42, 0.95)
      shaft(0, 0.55, 0, 0.26, 0.099, 0.12)
      shaft(0, 0.64, 0, 0.22, 0.064, 1.8)
      shaft(0, 0.79, 0, 0.18, 0.26, 0.5)
      shaft(0, 0.99, 0, 0.124, 0.22, 0.15)
      shaft(0, 1.18, 0, 0.054, 0.25, 1.77)
      for (const side of [-1, 1]) casing(side * 0.153, 1.059, 0, 0.058, 0.33, 0.113, 0.019, 0.86)
    }
  }
  const mesh = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return mesh
}
export function assembly(k: Kit, cx: number) {
  const enamel = k.shader(
    `
    varying vec3 at,nor;
    varying float enamel;
    uniform sampler2D rock;
    void main(){
      vec3 v=normalize(cameraPosition-at),n=normalize(nor);
      float occ=.48+.52*smoothstep(.35,2.1,at.y);
      float soft=.24+.42*n.y-.11*n.x*sign(at.x-2.39)+.045*n.z;
      vec3 r=reflect(-v,n);
      float strip=pow(abs(r.y),31.)*.28+pow(abs(r.x),43.)*.14;
      float rim=pow(1.-max(0.,dot(v,n)),2.7);
      vec3 grain=texture2D(rock,at.xy*vec2(7.,74.)+at.zy*vec2(.7,6.)).rgb;
      float brush=(grain.g-.5)*.082+(grain.r-.5)*.024;
      float value=clamp(enamel*soft*occ*.62+strip*.18+rim*.1+brush,.014,.62);
      if(enamel>1.)value=.68;
      float fog=smoothstep(4.,49.,length(at-cameraPosition));
      vec3 steel=vec3(value)*vec3(.88,.91,.94);
      gl_FragColor=vec4(mix(steel,vec3(.065,.068,.074),fog*.84),1.);
    }`,
    {},
    `
    attribute float finish;
    varying vec3 at,nor;
    varying float enamel;
    void main(){
      vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
      at=p.xyz;nor=mat3(modelMatrix*instanceMatrix)*normal;
      enamel=finish;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  )
  const batches = Array.from({ length: 4 }, (_, i) => {
    const mesh = new T.InstancedMesh(casting(i), enamel, stations * 2)
    mesh.frustumCulled = false
    if (i) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    k.root.add(mesh)
    return mesh
  })
  const base = new T.Matrix4(),
    pose = new T.Matrix4(),
    part = new T.Matrix4()
  const blocks: [V, V][] = [],
    lamps: [V, V][] = [],
    steel: [V, V][] = [],
    plates: [V, V][] = [],
    chips: [V, V][] = []
  const structure = k.surface(0, 0.35),
    machined = k.surface(2, 0.68)
  // The rails meet the original reactor at z=2.
  for (const side of [-1, 1]) {
    blocks.push(
      [
        [cx + side * 5.65, 0, 30],
        [7.4, 0.48, 56],
      ],
      [
        [cx + side * 9.45, 4, 30],
        [0.6, 10, 57],
      ],
    )
    for (const x of [1.06, 1.87, 2.45, 5.28, 7.82]) {
      steel.push([
        [cx + side * x, 0.49, 30],
        [0.155, 0.56, 56],
      ])
      lamps.push([
        [cx + side * x, 0.784, 30],
        [0.028, 0.012, 56],
      ])
    }
    steel.push([
      [cx + side * 3.78, 6.83, 30],
      [1.63, 0.39, 56],
    ])
    for (const x of [2.99, 3.13, 4.4])
      lamps.push([
        [cx + side * x, 6.61, 30],
        [0.042, 0.019, 56],
      ])
    for (let j = 0; j < stations; j++) {
      const z = 5 + j * pitch,
        x = cx + side * 3.85
      blocks.push(
        [
          [x, 0.23, z],
          [2.28, 0.26, 2.47],
        ],
        [
          [cx + side * 7.04, 3.47, z],
          [0.52, 7, 0.69],
        ],
      )
      steel.push(
        [
          [cx + side * 5.05, 6.21, z],
          [4.75, 0.23, 0.25],
        ],
        [
          [cx + side * 2.36, 0.84, z],
          [0.32, 0.29, 1.63],
        ],
      )
      lamps.push(
        [
          [cx + side * 6.76, 3.68, z + 0.3],
          [0.016, 4.63, 0.025],
        ],
        [
          [cx + side * 2.32, 1, z],
          [0.092, 0.016, 0.036],
        ],
      )
    }
  }
  blocks.push([
    [cx, 7.66, 30],
    [20, 0.63, 59],
  ])
  for (let j = 0; j < stations; j++) {
    const z = 5 + j * pitch
    steel.push([
      [cx, 7.01, z],
      [16, 0.12, 0.23],
    ])
    lamps.push([
      [cx, 6.88, z],
      [4.33, 0.024, 0.055],
    ])
  }
  for (let j = 0; j < 171; j++) {
    plates.push([
      [cx, 0.46, 2 + j * 0.33],
      [1.91, 0.17, 0.285],
    ])
    if (j % 6 === 0)
      chips.push([
        [cx, 0.61, 2.9 + j * 0.33],
        [1.19, 0.13, 0.85],
      ])
  }
  k.boxes(blocks, structure)
  k.boxes(steel, machined)
  k.boxes(lamps, k.flat([0.44, 0.46, 0.49]))
  const belt = k.boxes(plates, k.surface(2, 0.42))
  const carriers = k.group([0, 0, 0])
  k.boxes(chips, machined, carriers)
  k.boxes(
    chips.map(([p]) => [
      [cx, 0.698, p[2]],
      [0.67, 0.044, 0.53],
    ]),
    k.surface(3, 0.74),
    carriers,
  )
  k.boxes(
    chips.map(([p]) => [
      [cx, 0.73, p[2]],
      [0.21, 0.032, 0.21],
    ]),
    k.flat([0.75, 0.78, 0.83]),
    carriers,
  )
  const pins: [V, V][] = []
  for (const [p] of chips)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++)
        pins.push([
          [cx + side * 0.382, 0.702, p[2] - 0.207 + j * 0.084],
          [0.154, 0.022, 0.027],
        ])
      pins.push([
        [cx + side * 0.164, 0.736, p[2]],
        [0.031, 0.017, 0.304],
      ])
      pins.push([
        [cx, 0.736, p[2] + side * 0.152],
        [0.362, 0.017, 0.023],
      ])
    }
  k.boxes(pins, k.flat([0.42, 0.44, 0.47]), carriers)
  let initialized = false
  k.ticks.push((time, dt, offset) => {
    const cycle = time * 1.23 + offset * 5
    const advance = cycle * 0.63 + 4
    belt.position.z = -(advance % 0.33)
    carriers.position.z = -(advance % 1.98)
    for (let j = 0; j < stations * 2; j++) {
      const station = j >> 1,
        side = j % 2 ? 1 : -1
      const t = cycle + station * 0.82 + side * 0.67 + Math.max(0, motion.sector) * 0.54
      const shoulder = -0.28 + 0.128 * Math.sin(t)
      const elbow = -1.84 + 0.21 * Math.sin(t + 0.72)
      const wrist = -2.92 + 0.13 * Math.cos(t)
      base.makeRotationY((side === 1 ? PI : 0) + 0.124 * Math.sin(t))
      base.setPosition(cx + side * 3.85, 0.36, 5 + station * pitch)
      if (!initialized) batches[0].setMatrixAt(j, base)
      pose
        .copy(base)
        .multiply(part.makeTranslation(0, 1.29, 0))
        .multiply(part.makeRotationZ(shoulder))
      batches[1].setMatrixAt(j, pose)
      pose.multiply(part.makeTranslation(0, 2.04, 0)).multiply(part.makeRotationZ(elbow - shoulder))
      batches[2].setMatrixAt(j, pose)
      pose.multiply(part.makeTranslation(0, 2.32, 0)).multiply(part.makeRotationZ(wrist - elbow))
      batches[3].setMatrixAt(j, pose)
    }
    for (let i = initialized ? 1 : 0; i < 4; i++) batches[i].instanceMatrix.needsUpdate = true
    initialized = true
  })
}

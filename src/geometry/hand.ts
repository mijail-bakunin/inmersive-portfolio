import * as T from 'three'

// Measurements in millimetres. The heel of the palm and finger pads sit at y = 0.
// Each section describes z, lateral centre, half width, dorsal and palmar heights.
type Section = [number, number, number, number, number]
type Profile = { sections: Section[]; tip: number; length: number; roll: number }
const palm: Profile = {
  tip: 0,
  length: 0,
  roll: 0,
  sections: [
    [-47, -15, 0, 14, 14],
    [-43, -14, 16, 21, 8],
    [-38, -8, 28, 24, 6],
    [-29, -3, 36, 27, 4],
    [-18, -1, 41, 31, 3],
    [-6, 0, 42, 32, 3],
    [11, -1, 42, 33, 3],
    [30, -2, 40, 35, 1],
    [47, -3, 37, 37, 0],
    [61, -1, 33, 39, 0],
    [74, 1, 30, 41, 1],
    [82, 1, 30, 42, 2],
  ],
}

// Slightly abducted fingers. The proximal and distal joints each have their own
// bony widening and the fleshy tip flattens against the stone.
function finger(
  x: number,
  z: number,
  dx: number,
  length: number,
  width: number,
  roll: number,
): Profile {
  const sections: Section[] = [
    [1, 0, 0, 6, 6],
    [0.986, 0.045, 0.45, 10, 2.4],
    [0.954, 0.06, 0.72, 13, 0.3],
    [0.9, 0.06, 0.81, 15, 0],
    [0.84, 0.04, 0.78, 16, 0.8],
    [0.78, 0, 0.76, 17, 2],
    [0.73, 0, 0.82, 19, 2.6],
    [0.64, 0, 0.8, 20, 4],
    [0.55, 0, 0.84, 22, 4],
    [0.46, 0, 0.94, 25, 5],
    [0.39, 0, 0.92, 25, 5],
    [0.24, 0, 0.91, 26, 4],
    [0.1, 0, 1, 29, 4],
    [0, 0, 1.06, 31, 4],
    [-0.12, 0, 1.08, 29, 5],
    [-0.25, 0, 0.86, 25, 8],
    [-0.36, 0, 0, 16, 16],
  ]
  const size = width / 10
  return {
    tip: z - length,
    length,
    roll,
    sections: sections.map(([t, bend, r, high, low]) => [
      z - t * length,
      x + (t - bend) * dx,
      r * width,
      high * size,
      low * size,
    ]),
  }
}

const digits = [
  finger(-31, -23, -14, 90, 10.3, -0.09),
  finger(-10, -25, -3, 100, 10.5, -0.04),
  finger(11, -20, 7, 93, 9.8, 0.06),
  finger(30, -11, 16, 77, 8.5, 0.13),
]
const thumb: Profile = {
  tip: -49,
  length: 93,
  roll: -0.58,
  sections: [
    [-49, -68, 0, 7, 7],
    [-47, -68, 5.6, 13, 1],
    [-42, -67, 9, 16, 0],
    [-35, -65, 10, 19, 0],
    [-28, -62, 10, 20, 1],
    [-22, -59, 11, 22, 1],
    [-14, -55, 11, 22, 2],
    [-4, -50, 12, 23, 2],
    [6, -44, 14, 26, 1],
    [18, -37, 16, 28, 0],
    [32, -31, 17, 30, 0],
    [45, -25, 15, 32, 1],
    [57, -20, 11, 33, 4],
    [70, -15, 0, 21, 21],
  ],
}
const profiles = [palm, ...digits, thumb]
const ramp = (x: number) => Math.max(0, Math.min(1, x))
const bell = (x: number) => Math.exp(-x * x)

// Interpolate a whole transverse section once per row. The tangents use the
// spacing of adjacent slices so that the fingertips can be sampled more finely.
function sectionAt({ sections }: Profile, z: number) {
  if (z < sections[0][0] || z > sections.at(-1)![0]) return
  let i = 0
  while (sections[i + 1][0] < z) i++
  const a = sections[i],
    b = sections[i + 1],
    span = b[0] - a[0],
    t = (z - a[0]) / span
  const l = sections[i - 1] ?? a,
    r = sections[i + 2] ?? b
  const slice = [z]
  for (let j = 1; j <= 4; j++) {
    const da = (b[j] - l[j]) / (b[0] - l[0]),
      db = (r[j] - a[j]) / (r[0] - a[0])
    slice.push(
      a[j] + (b[j] - a[j]) * t * t * (3 - 2 * t) + span * t * (1 - t) * (da * (1 - t) - db * t),
    )
  }
  return slice
}

function handSample(x: number, z: number, slices: (number[] | undefined)[]) {
  // Squared half thickness is also an implicit contour. Blend it around the
  // commissures and thenar eminence so the hand forms one continuous surface.
  let field = -160,
    centre = 16,
    local = 0,
    part = 0
  for (let i = 0; i < slices.length; i++) {
    const row = slices[i]
    if (!row || row[2] < 0.001 || Math.abs(x - row[1]) > row[2] + 6) continue
    const u = (x - row[1]) / row[2],
      u2 = u * u
    const half = (row[3] - row[4]) * 0.5
    const f = half * half * (1 - u2) * (1 + (i === 0 ? 0.85 : 0.18) * Math.min(1, u2))
    const blend = i === 5 ? 135 : 84
    const t = ramp(0.5 + (0.5 * (f - field)) / blend)
    if (!t) continue
    field += t * (f - field) + blend * t * (1 - t)
    centre += t * ((row[3] + row[4]) * 0.5 - centre)
    if (t > 0.5) {
      part = i
      local = u
    }
  }
  const point = {
    x,
    z,
    field,
    centre,
    top: -1,
    bottom: -1,
    edgeX: -1,
    edgeZ: -1,
    high: 0,
    low: 0,
    tone: 1,
    nail: 0,
  }
  if (field < 0) return point
  const radius = Math.sqrt(field)
  let relief = 0,
    shade = 1,
    nail = 0
  if (z > -53) {
    // Extensor tendons run from individual knuckles towards the wrist.
    const reach = ramp((z + 28) / 106)
    for (const digit of digits) {
      const [joint, centre] = digit.sections[13]
      const d = x - centre * (1 - 0.58 * reach)
      const bone = bell((z - joint) / 10)
      relief += bone * (2.1 * bell(d / 6) - 0.56 * bell((Math.abs(d) - 10) / 4))
      relief += (1 - reach) * ramp((z - joint + 6) / 18) * (1.53 * bell(d / 3.3) + 0.75 * bell(d / 6))
      shade -= bone * 0.14 * bell((Math.abs(d) - 10) / 4.5)
    }
    relief +=
      2.2 * bell((x + 32) / 10) * bell((z - 20) / 22) + 2.4 * bell((x - 23) / 5) * bell((z - 68) / 8)
    const vein =
      bell((x - 9 + 0.28 * z + 2 * Math.sin(z * 0.17)) / 1.8) * bell((z - 30) / 29) +
      bell((x + 14 - 0.48 * z + Math.sin(z * 0.34)) / 1.7) * bell((z - 13) / 15) +
      bell((x - 25 + 0.11 * z + 1.8 * Math.sin(z * 0.2)) / 2) * bell((z - 27) / 25)
    relief += vein * 0.43
    shade -= vein * 0.08
    relief *= ramp((82 - z) / 9)
    shade = 1 + (shade - 1) * ramp((82 - z) / 9)
  }
  if (part) {
    const digit = profiles[part],
      d = z - digit.tip,
      u = local - digit.roll * 0.5
    const s = digit.length / 100
    // Curved transverse creases over the two interphalangeal joints.
    const dist = d / s - 1.25 * u * u + 0.4 * Math.sin(u * 5 + x)
    const joint = part === 5 ? dist - 29 : Math.min(Math.abs(dist - 27), Math.abs(dist - 55))
    const crease = (bell(joint / 1.05) + 0.53 * bell((Math.abs(joint) - 2.7) / 0.76)) * bell(u)
    relief -= 0.65 * crease
    shade -= 0.29 * crease + 0.09 * bell(joint / 6)
    relief += digit.roll * 2.5 * u * ramp((29 - d) / 12)
    // A domed nail bed, recessed cuticle and narrow free edge are part of the
    // finger itself, which keeps the nail attached during the contact motion.
    const a = u / (part === 5 ? 0.56 : 0.68),
      b = (d / s - 9.4 + 0.45 * a * a) / 6.9
    const border = a ** 4 + b ** 4
    nail = ramp(1.75 - border)
    const fold = bell((border - 1.45) / 0.57)
    relief += 0.52 * nail - 0.46 * fold
    shade += nail * (0.09 + 0.22 * ramp((-b - 0.62) * 5)) - fold * 0.24
  }
  point.high = centre + radius + relief * ramp(radius / 6)
  point.low = Math.max(0, centre - radius)
  point.tone = shade * (0.56 + 0.44 * ramp(radius / 7))
  point.nail = nail
  return point
}

type Point = ReturnType<typeof handSample>

function skinGeometry(positions: number[], uv: number[], skin: number[], indices: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('pigment', new T.Float32BufferAttribute(skin, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  // Both meshes meet on the same elliptical section. Match the normal there
  // analytically so highlights travel continuously over the wrist.
  const normals = g.getAttribute('normal')
  const n = new T.Vector3(),
    wrist = new T.Vector3()
  for (let i = 0; i < normals.count; i++) {
    const z = uv[2 * i + 1]
    if (z < 73 || z > 82) continue
    const u = Math.max(-1, Math.min(1, (uv[2 * i] - 1) / 30))
    const h = Math.sqrt((1 - u * u) * (1 + 0.85 * u * u))
    const sign = positions[3 * i + 1] > 0.022 ? 1 : -1
    wrist.set((u * (0.15 + 1.7 * u * u) * 2) / 3, sign * h, -0.045 * h * sign).normalize()
    n.fromBufferAttribute(normals, i)
      .lerp(wrist, (z - 73) / 9)
      .normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}

export function handGeometry() {
  const positions: number[] = [],
    uv: number[] = [],
    skin: number[] = [],
    indices: number[] = []
  function vertex(x: number, y: number, z: number, tone: number, nail: number) {
    const index = positions.length / 3
    positions.push(x * 0.001, y * 0.001, z * 0.001)
    uv.push(x, z)
    skin.push(tone, nail)
    return index
  }
  // Clip only boundary cells. The dorsal and palmar surfaces share each edge
  // vertex, including the narrow gaps between fingers.
  function edge(a: Point, b: Point): number {
    if (a.field === 0) return a.top
    if (b.field === 0) return b.top
    if (a.x > b.x || a.z > b.z) return edge(b, a)
    const key = a.x === b.x ? 'edgeZ' : 'edgeX'
    if (a[key] < 0) {
      const t = a.field / (a.field - b.field)
      a[key] = vertex(
        a.x + (b.x - a.x) * t,
        a.centre + (b.centre - a.centre) * t,
        a.z + (b.z - a.z) * t,
        0.54,
        0,
      )
    }
    return a[key]
  }
  function cell(a: Point, b: Point, c: Point, d: Point) {
    if (a.top < 0 && b.top < 0 && c.top < 0 && d.top < 0) return
    if (a.top >= 0 && b.top >= 0 && c.top >= 0 && d.top >= 0) {
      indices.push(
        a.top,
        b.top,
        d.top,
        d.top,
        b.top,
        c.top,
        a.bottom,
        d.bottom,
        b.bottom,
        d.bottom,
        c.bottom,
        b.bottom,
      )
      return
    }
    const corners = [a, b, c, d, a],
      top: number[] = [],
      bottom: number[] = []
    for (let i = 0; i < 4; i++) {
      const p = corners[i],
        q = corners[i + 1]
      if (p.top >= 0) {
        top.push(p.top)
        bottom.push(p.bottom)
      }
      if (p.top >= 0 !== q.top >= 0) {
        const j = edge(p, q)
        top.push(j)
        bottom.push(j)
      }
    }
    for (let i = 2; i < top.length; i++)
      indices.push(top[0], top[i - 1], top[i], bottom[0], bottom[i], bottom[i - 1])
  }
  let last: Point[] = []
  // Retain the millimetre sampling for nail folds and knuckles. The long,
  // smoother surfaces across the back of the hand need half as many rows.
  for (let z = -126; z <= 82; z += z < -6 ? 1 : 2) {
    const slices = profiles.map((p) => sectionAt(p, z))
    const row: Point[] = []
    for (let x = -80; x <= 57; x++) {
      const p = handSample(x, z, slices),
        i = row.length
      if (p.field >= 0) {
        p.top = vertex(x, p.high, z, p.tone, p.nail)
        p.bottom = p.field === 0 ? p.top : vertex(x, p.low, z, 0.74, 0)
      }
      if (i && last.length) cell(last[i - 1], row[i - 1], p, last[i])
      row.push(p)
    }
    last = row
  }
  return skinGeometry(positions, uv, skin, indices)
}

// The first ring uses the exact outline of the wrist. Its cross section becomes
// rounder towards the elbow. The bend is evaluated on the GPU in the skin shader.
export function forearmGeometry() {
  const positions: number[] = [],
    uv: number[] = [],
    skin: number[] = [],
    indices: number[] = []
  const rings = 24,
    sides = 120
  for (let i = 0; i <= rings; i++) {
    const t = i / rings,
      muscle = Math.sin(t * Math.PI * 0.66) ** 1.65
    for (let j = 0; j < sides; j++) {
      const u = 1 - Math.abs(60 - j) / 30,
        dorsal = j <= 60
      const width = 30 + muscle * 18,
        depth = 20 + muscle * 22 + 3 * t
      const h = depth * Math.sqrt((1 - u * u) * (1 + (0.85 - 0.74 * t) * u * u))
      const ridge = dorsal
        ? 1.4 * bell((u + 0.54 - 0.8 * t) / 0.18) * bell((t - 0.26) / 0.22) * ramp(t * 12)
        : 0
      const x = 1 + width * u,
        y = 22 + (dorsal ? h + ridge : -h),
        z = 82 + 400 * t
      positions.push(x * 0.001, y * 0.001, z * 0.001)
      uv.push(x, z)
      skin.push((dorsal ? 0.56 + 0.44 * ramp(h / 7) : 0.74) * (1 - 0.28 * t), 0)
      if (i === rings) continue
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  return skinGeometry(positions, uv, skin, indices)
}

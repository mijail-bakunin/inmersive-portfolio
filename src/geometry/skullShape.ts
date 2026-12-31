// Signed distance fields in the portrait's local coordinates. The skull is
// generated from these anatomical volumes without an imported model.
type V = readonly [number, number, number]
type Ellipsoid = readonly [V, V]

export const skullBounds = {
  center: [0.1, -0.18, -0.16] as V,
  half: [1.22, 1.55, 1.2] as V,
}

function ellipsoid(x: number, y: number, z: number, center: V, radius: V) {
  const a = (x - center[0]) / radius[0]
  const b = (y - center[1]) / radius[1]
  const c = (z - center[2]) / radius[2]
  return (Math.sqrt(a * a + b * b + c * c) - 1) * Math.min(...radius)
}
function blend(a: number, b: number, width: number) {
  const h = Math.max(width - Math.abs(a - b), 0) / width
  return Math.min(a, b) - h * h * width * 0.25
}
function capsule(x: number, y: number, z: number, a: V, b: V, r: number) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2]
  const t = Math.max(
    0,
    Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)),
  )
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy, z - a[2] - t * dz) - r
}
const vault: readonly Ellipsoid[] = [
  [
    [0.1, 0.25, -0.43],
    [0.88, 0.83, 0.72],
  ],
  [
    [0.1, -0.28, -0.27],
    [0.72, 0.52, 0.62],
  ],
  [
    [0.08, -0.49, 0.15],
    [0.6, 0.44, 0.35],
  ],
  [
    [0.08, -0.75, 0.22],
    [0.44, 0.23, 0.29],
  ],
  [
    [0.045, -0.12, 0.39],
    [0.105, 0.32, 0.15],
  ],
]
const cheek: readonly Ellipsoid[] = [
  [
    [-0.49, -0.25, 0.17],
    [0.27, 0.14, 0.23],
  ],
  [
    [0.71, -0.14, 0.17],
    [0.27, 0.14, 0.23],
  ],
  [
    [-0.43, 0.37, 0.25],
    [0.39, 0.105, 0.17],
  ],
  [
    [0.52, 0.49, 0.25],
    [0.39, 0.105, 0.17],
  ],
  [
    [-0.62, -0.65, -0.14],
    [0.09, 0.3, 0.19],
  ],
  [
    [0.81, -0.65, -0.14],
    [0.09, 0.3, 0.19],
  ],
]
const jaw: readonly V[] = [
  [-0.63, -0.48, -0.21],
  [-0.64, -0.82, -0.17],
  [-0.6, -1.06, -0.07],
  [-0.46, -1.25, 0.09],
  [-0.22, -1.39, 0.25],
  [0.1, -1.43, 0.31],
  [0.41, -1.39, 0.25],
  [0.66, -1.25, 0.09],
  [0.8, -1.06, -0.07],
  [0.84, -0.82, -0.17],
  [0.83, -0.48, -0.21],
]
const arches: readonly (readonly V[])[] = [
  [
    [-0.66, -0.19, 0.22],
    [-0.78, -0.2, 0.02],
    [-0.81, -0.16, -0.25],
    [-0.71, -0.12, -0.48],
  ],
  [
    [0.85, -0.09, 0.22],
    [0.97, -0.1, 0.02],
    [1.0, -0.06, -0.25],
    [0.91, -0.02, -0.48],
  ],
]
const teeth = Array.from({ length: 14 }, (_, i) => {
  const angle = (i - 6.5) * 0.19
  const index = Math.floor(Math.abs(i - 6.5))
  return { x: 0.1 + Math.sin(angle) * 0.5, z: 0.43 - (1 - Math.cos(angle)) * 0.56, angle, index }
})
function tooth(
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  angle: number,
  index: number,
  lower: boolean,
) {
  const dx = x - tx,
    dz = z - tz
  const u = dx * Math.cos(angle) - dz * Math.sin(angle)
  const w = dx * Math.sin(angle) + dz * Math.cos(angle)
  const v = y - ty
  // Rounded crowns with a shallow groove between the molar cusps.
  const width = [0.046, 0.04, 0.04, 0.047, 0.049, 0.05, 0.049][index]!
  const root = Math.max(0, Math.min(1, 0.5 + (lower ? -v : v) / 0.18))
  const taper = 1 - root * 0.24
  const a = Math.abs(u / (width * taper))
  const b = Math.abs(v / (lower ? 0.078 : index === 2 ? 0.108 : 0.096))
  const c = Math.abs(w / (0.065 * taper))
  // Canines narrow toward the biting tip; molars have rounded cusps.
  const tip = index === 2 ? Math.max(0, (lower ? v : -v) / 0.11) : 0
  const cusp = index > 2 ? 0.007 * Math.cos(u * 115) * Math.cos(w * 94) : 0
  return (Math.pow(a ** 4 + b ** 4 + c ** 4, 0.25) - 1) * 0.047 + tip * Math.abs(u) * 0.2 + cusp
}
function jawSegment(x: number, y: number, z: number, a: V, b: V, r: number) {
  const scale = (p: V): V => [p[0], p[1] * 0.74, p[2] * 1.26]
  return capsule(x, y * 0.74, z * 1.26, scale(a), scale(b), r)
}
export function skullDistance(x: number, y: number, z: number) {
  if (Math.abs(x - 0.1) > 1.12 || y > 1.23 || y < -1.63 || z < -1.23 || z > 0.72) return 0.12
  let d = 2
  for (const [c, r] of vault) d = blend(d, ellipsoid(x, y, z, c, r), 0.085)
  for (const [c, r] of cheek) d = blend(d, ellipsoid(x, y, z, c, r), 0.07)
  if (y < 0.15 && y > -0.65) {
    for (const arch of arches)
      for (let i = 1; i < arch.length; i++)
        d = blend(d, capsule(x, y, z, arch[i - 1]!, arch[i]!, 0.075), 0.025)
  }
  // Orbital bowls, sloping inward toward the nasal bridge.
  const left = ellipsoid(x, y, z, [-0.43, 0.105, 0.49], [0.365, 0.285, 0.47])
  const right = ellipsoid(x, y, z, [0.52, 0.225, 0.49], [0.375, 0.29, 0.47])
  d = -blend(-d, Math.min(left, right), 0.032)
  // Pear-shaped nasal aperture and the smaller infraorbital foramina.
  const noseWidth = 0.145 + 0.07 * Math.max(0, Math.min(1, (-y - 0.29) / 0.43))
  const nose = ellipsoid(x, y, z, [0.055, -0.49, 0.48], [noseWidth, 0.255, 0.37])
  d = -blend(-d, nose, 0.024)
  // The thin vomer and curled turbinates sit inside the nasal aperture.
  if (y < -0.29 && y > -0.76 && z < 0.4 && z > -0.05) {
    const septum = ellipsoid(x, y, z, [0.055, -0.52, 0.15], [0.024, 0.2, 0.12])
    const turbinates = Math.min(
      ellipsoid(x, y, z, [-0.055, -0.57, 0.12], [0.052, 0.105, 0.09]),
      ellipsoid(x, y, z, [0.16, -0.55, 0.12], [0.052, 0.105, 0.09]),
    )
    d = blend(d, Math.min(septum, turbinates), 0.018)
  }
  const foramina = Math.min(
    ellipsoid(x, y, z, [-0.53, -0.34, 0.46], [0.044, 0.04, 0.11]),
    ellipsoid(x, y, z, [0.7, -0.23, 0.46], [0.044, 0.04, 0.11]),
  )
  d = Math.max(d, -foramina)
  if (y < -0.3) {
    let mandible = 2
    for (let i = 1; i < jaw.length; i++)
      mandible = Math.min(
        mandible,
        jawSegment(x, y, z, jaw[i - 1]!, jaw[i]!, i > 3 && i < 9 ? 0.105 : 0.086),
      )
    mandible = blend(mandible, ellipsoid(x, y, z, [0.1, -1.38, 0.29], [0.37, 0.16, 0.17]), 0.055)
    const mental = Math.min(
      ellipsoid(x, y, z, [-0.27, -1.33, 0.4], [0.045, 0.045, 0.11]),
      ellipsoid(x, y, z, [0.47, -1.33, 0.4], [0.045, 0.045, 0.11]),
    )
    mandible = Math.max(mandible, -mental)
    d = Math.min(d, mandible)
  }
  if (y < -0.72 && y > -1.26 && z > -0.08) {
    for (const t of teeth) {
      const stagger = 0.009 * Math.sin(t.angle * 12) + 0.006 * (t.index % 2)
      d = Math.min(d, tooth(x, y, z, t.x, -0.92 + stagger, t.z, t.angle, t.index, false))
      d = Math.min(d, tooth(x, y, z, t.x, -1.13 - stagger, t.z - 0.022, t.angle, t.index, true))
    }
  }
  // Low-amplitude surface irregularity is complemented by finer shader pores.
  const rough = Math.sin(x * 37 + y * 13) * Math.sin(y * 31 - z * 19) * Math.sin(z * 29 + x * 11)
  return d + rough * 0.0025
}

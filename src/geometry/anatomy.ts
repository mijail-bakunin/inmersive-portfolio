import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
type XYZ = [number, number, number]
const { abs, exp, sin, cos, PI, sqrt } = Math
const sq = (x: number) => x * x
// y, half width, front and rear contours, from the symphysis to the crown.
const skull = [
  [-1.5, 0.014, 0.84, 0.79],
  [-1.47, 0.29, 0.97, 0.34],
  [-1.35, 0.52, 1.064, -0.02],
  [-1.13, 0.706, 1.012, -0.45],
  [-0.89, 0.824, 1.052, -0.72],
  [-0.6, 0.916, 1.05, -0.98],
  [-0.27, 1.016, 1.02, -1.13],
  [-0.02, 1.064, 1.035, -1.22],
  [0.26, 1.049, 1.04, -1.265],
  [0.56, 1.08, 1.08, -1.31],
  [0.88, 1.094, 1.045, -1.29],
  [1.19, 1.055, 0.996, -1.2],
  [1.44, 0.928, 0.87, -1.067],
  [1.68, 0.668, 0.62, -0.787],
  [1.84, 0.365, 0.348, -0.5],
  [1.91, 0.012, -0.03, -0.065],
]
function profile(y: number, col: number) {
  let i = 0
  while (i < skull.length - 2 && skull[i + 1][0] < y) i++
  const a = skull[Math.max(0, i - 1)],
    b = skull[i],
    c = skull[i + 1],
    d = skull[Math.min(i + 2, skull.length - 1)]
  const h = c[0] - b[0],
    t = (y - b[0]) / h
  const m = (h * (c[col] - a[col])) / (c[0] - a[0]),
    n = (h * (d[col] - b[col])) / (d[0] - b[0])
  return (
    b[col] + t * (m + t * (3 * (c[col] - b[col]) - 2 * m - n + t * (m + n - 2 * (c[col] - b[col]))))
  )
}
// Signed relief across the facial plane, measured in head-local units.
function relief(x: number, y: number) {
  const u = abs(x)
  const g = (a: number, b: number, w: number, h: number) => exp(-sq((u - a) / w) - sq((y - b) / h))
  let z =
    0.102 * g(0.48, 0.56 + 0.067 * sin((u - 0.25) * 5), 0.43, 0.139) +
    0.075 * g(0.12, 0.55, 0.24, 0.275)
  z -= 0.178 * g(0.433, 0.274, 0.348, 0.215) + 0.072 * g(0.926, 0.34, 0.166, 0.29)
  z += 0.13 * g(0.653, -0.047, 0.305, 0.24) - 0.066 * g(0.71, -0.477, 0.183, 0.33)
  // Bridge, tip, alae and recessed nostrils.
  z += (0.31 - 0.11 * y) * g(0, 0.045, 0.127 + 0.023 * cos(y * 8), 0.543)
  z += 0.155 * g(0, -0.221, 0.188, 0.16) + 0.145 * g(0.19, -0.285, 0.097, 0.093)
  z -= 0.114 * g(0.147, -0.344, 0.057, 0.037) + 0.096 * g(0.045, -0.415, 0.16, 0.057)
  z += 0.063 * g(0.32, -0.459, 0.171, 0.19) - 0.039 * g(0.313 - 0.36 * (y + 0.38), -0.509, 0.056, 0.217)
  z += 0.053 * g(0.075, -0.517, 0.051, 0.114) + 0.079 * g(0, -0.737, 0.447, 0.316)
  // Cupid's bow, labial fissure and chin fold.
  const line = -0.723 - 0.008 * cos(14 * u) + 0.008 * sin(u * 10) - 0.005 * sq(u / 0.45)
  z += 0.119 * g(0.108, line + 0.074 + 0.019 * exp(-sq((u - 0.111) / 0.084)), 0.182, 0.069)
  z += 0.132 * g(0.041, line - 0.081, 0.248, 0.073)
  z -= 0.065 * g(0.058, line, 0.315, 0.017) + 0.023 * g(0.363, -0.723, 0.061, 0.077)
  z += 0.081 * g(0, -1.257, 0.336, 0.186) - 0.04 * g(0, -0.976, 0.35, 0.078)
  return z
}
export function patch(w: number, h: number, point: (u: number, v: number) => XYZ) {
  const p = [],
    uv = [],
    indices = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const u = i / w,
        v = j / h
      p.push(...point(u, v))
      uv.push(u, v)
      if (i < w && j < h) {
        const a = j * (w + 1) + i,
          b = a + w + 1
        indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function bust(low: boolean) {
  const res = low ? 150 : 236
  const head = patch(res * 2, res, (u, v) => {
    const a = (u - 0.5) * PI * 2,
      y = -1.5 + v * 3.41,
      s = sin(a),
      c = cos(a)
    const width = profile(y, 1),
      front = profile(y, 2),
      back = profile(y, 3)
    const x = width * s
    let z = (front + back) / 2 + ((front - back) / 2) * c
    if (c > 0) z += relief(x, y) * Math.min(1, c * 1.88) + 0.122 * s * s * c
    // Raise the mandibular angle behind the chin.
    return [x, y + Math.max(0, -y - 0.54) * (0.194 - 0.194 * c), z]
  })
  const parts = [
    head,
    patch(112, 65, (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        b = 1 - v,
        y = -0.38 - 2.42 * b
      const shoulder = 1.63 * T.MathUtils.smoothstep(b, 0.48, 1)
      const tendon = exp(-sq((abs(a) - 1.58 + 0.97 * b) / 0.18)) * 0.107
      const radius = 0.553 + shoulder + tendon + 0.076 * cos(a * 2 + y)
      return [
        sin(a) * radius,
        y - 0.13 * shoulder * sq(sin(a)),
        cos(a) * (0.686 + shoulder * 0.38 + tendon) - 0.24 + 0.14 * b,
      ]
    }),
  ]
  for (const sign of [-1, 1]) {
    const eye = patch(60, 24, (u, v) => {
      const a = u * 2 - 1,
        e = 1 - a * a,
        x = 0.452 + 0.291 * a * sign
      const y = 0.229 + 0.016 * a * sign + e * (v * 0.149 - 0.068)
      const z = 0.868 - 0.166 * a * sign - 0.114 * a * a + 0.081 * e - 0.044 * sq(2 * v - 1) * e
      return [sign * x, y, z]
    })
    parts.push(eye)
    for (const top of [-1, 1]) {
      parts.push(
        patch(60, 14, (u, v) => {
          const a = u * 2 - 1,
            e = 1 - a * a,
            x = 0.452 + 0.291 * a * sign
          const y =
            0.229 + 0.016 * a * sign + e * (top === 1 ? 0.081 : -0.068) + top * v * (0.009 + 0.098 * e)
          const z =
            0.868 -
            0.166 * a * sign -
            0.114 * a * a +
            0.039 * e +
            0.039 * sin(v * PI * 1.3) * sqrt(e) -
            0.055 * v * v
          return [sign * x, y, z]
        }),
      )
    }
    for (const [r, dep] of [
      [0.075, 0.009],
      [0.032, 0.014],
    ]) {
      parts.push(
        patch(48, 8, (u, v) => {
          const a = 2 * PI * u,
            x = r * v * cos(a),
            y = r * v * sin(a)
          return [
            sign * 0.45 + x,
            0.224 + y,
            0.95 + dep - 0.57 * x * sign - 0.215 * sq(x / 0.291) - 0.059 * sq(y / 0.106),
          ]
        }),
      )
    }
    parts.push(
      patch(66, 46, (u, v) => {
        const a = 2 * PI * u,
          r = v * (0.95 + 0.12 * sin(a)),
          helix = 0.073 * exp(-sq((v - 0.79) / 0.14))
        return [
          sign * (0.996 + 0.172 * r * cos(a) + 0.067 * sin(a) * r),
          0.045 + 0.355 * sin(a) * r,
          -0.055 + 0.15 * r * cos(a) + helix - 0.196 * sq(v),
        ]
      }),
    )
  }
  // Swept, fluted locks follow the skull, with an irregular widow’s peak.
  parts.push(
    patch(240, 74, (u, v) => {
      const a = (u - 0.5) * 2 * PI
      const start = 1.2 - 0.84 * (1 - cos(a)) - 0.135 * cos(4 * a) + 0.056 * sin(7 * a)
      const t = Math.asin((start - 0.28) / 1.8) + (PI / 2 - Math.asin((start - 0.28) / 1.8)) * v
      const curl = sin(a * 9 + t * 8 + sin(a * 5 - t * 6) * 1.34)
      const ridge = a * 14 + 1.7 * sin(t * 4 + a * 5) + 0.7 * curl
      const r =
        1.284 +
        0.065 * cos(ridge) +
        0.016 * cos(4 * ridge) +
        0.013 * sin(7 * ridge) +
        0.037 * curl -
        0.43 * exp(-v * 49)
      return [
        r * sin(a) * cos(t),
        0.28 + (1.79 + 0.45 * (r - 1.28)) * sin(t),
        1.11 * r * cos(a) * cos(t) - 0.124,
      ]
    }),
  )
  const tresses: T.BufferGeometry[] = []
  // Sweep fluted, tapering marble locks along a centre part, tucked behind
  // the ears. Cache the Frenet basis once per strand during mesh creation.
  const segments = low ? 32 : 54
  function strand(points: XYZ[], radius: number, flutes = 6, flat = 1) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const frames = curve.computeFrenetFrames(segments, false)
    const samples = curve.getSpacedPoints(segments)
    tresses.push(
      patch(low ? 20 : 32, segments, (u, v) => {
        const i = Math.round(v * segments),
          p = samples[i],
          right = frames.normals[i],
          up = frames.binormals[i]
        const a = 2 * PI * u
        const curl = flutes * a + v * 6.4 + sin(v * 15) * 0.78
        const w =
          radius *
          (0.11 + 0.89 * Math.pow(Math.max(0, sin(PI * v)), 0.44)) *
          (1 + 0.118 * cos(curl) + 0.045 * cos(curl * 2))
        const x = cos(a) * w,
          y = sin(a) * w * flat
        return [
          p.x + x * right.x + y * up.x,
          p.y + x * right.y + y * up.y,
          p.z + x * right.z + y * up.z,
        ]
      }),
    )
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      const v = row / 5,
        path: XYZ[] = []
      for (let j = 0; j <= 15; j++) {
        const t = j / 15,
          a = t * 2.38 + 0.015
        const wave = 0.079 * sin(t * 16 + row * 0.67) + 0.027 * sin(t * 28 + row * 0.44)
        const h =
          1.16 + 0.83 * v - 0.96 * Math.pow(t, 0.86) - 0.39 * t * t + 0.114 * sin(t * 6.6) + wave
        const r =
          (1.18 + wave * 0.74 + 0.04 * sin(t * 6 + v * 3.45)) *
          sqrt(Math.max(0.056, 1 - sq((h - 0.27) / 1.91)))
        path.push([side * sin(a) * r, h, cos(a) * r * 1.13 - 0.106 - 0.21 * v])
      }
      strand(path, 0.158 + 0.043 * sin(v * PI), 7)
    }
    strand(
      [
        [side * 0.84, 0.93, 0.58],
        [side * 1.05, 0.63, 0.42],
        [side * 1.036, 0.36, 0.28],
        [side * 1.112, 0.17, 0.21],
        [side * 1.061, -0.025, 0.22],
        [side * 0.973, -0.12, 0.28],
      ],
      0.092,
      5,
    )
    strand(
      [
        [side * 1.04, 0.31, -0.4],
        [side * 1.17, -0.18, -0.31],
        [side * 0.942, -0.59, -0.18],
        [side * 0.995, -1.05, -0.056],
        [side * 0.817, -1.39, -0.105],
        [side * 0.754, -1.43, 0.147],
      ],
      0.088,
      4,
    )
    for (let j = 0; j < 5; j++) {
      const a = j * 0.36
      strand(
        [
          [side * 0.15, 1.42, -0.8],
          [side * (0.62 + 0.23 * cos(a)), 1.11 + a * 0.38, -1.07],
          [side * 0.782, 0.57 + a * 0.35, -1.31],
          [side * 0.362, 0.27 + a * 0.21, -1.52],
          [0, 0.52, -1.39],
        ],
        0.166,
        6,
      )
    }
  }
  // A double fillet ties the two banks of hair.
  for (let row = 0; row < 2; row++) {
    const path: XYZ[] = []
    for (let j = 0; j <= 36; j++) {
      const a = (j / 36 - 0.5) * 3.8
      path.push([1.36 * sin(a), 0.22 + 1.92 * cos(a), -0.386 + 0.77 * cos(a) - row * 0.15])
    }
    strand(path, row === 0 ? 0.061 : 0.039, 2)
  }
  parts.push(mergeGeometries(tresses))
  tresses.forEach((g) => g.dispose())
  return parts
}

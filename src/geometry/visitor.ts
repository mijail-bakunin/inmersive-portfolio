import * as T from 'three'

// Frontal portrait in millimetres for the altar's orthographic reflection.
// Each row sets elevation, half width and depth on the midline and temple.
type Section = [number, number, number, number]
const contour: Section[] = [
  [-105, 1, 12, 11],
  [-102, 16, 23, 4],
  [-95, 29, 31, -3],
  [-82, 45, 34, -14],
  [-68, 55, 35, -20],
  [-48, 60, 36, -24],
  [-27, 66, 37, -25],
  [-13, 68, 37, -25],
  [2, 67, 35, -26],
  [16, 67, 38, -27],
  [34, 69, 39, -31],
  [52, 69, 37, -32],
  [68, 66, 35, -32],
  [81, 58, 29, -30],
  [94, 43, 19, -26],
  [102, 24, 6, -21],
  [106, 1, -7, -8],
]
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const bell = (x: number) => Math.exp(-x * x)

function section(y: number) {
  let i = 0
  while (contour[i + 1][0] < y) i++
  const a = contour[i],
    b = contour[i + 1],
    left = contour[i - 1] ?? a,
    right = contour[i + 2] ?? b
  const step = b[0] - a[0],
    t = (y - a[0]) / step
  function interpolate(j: number) {
    const m = (b[j] - left[j]) / (b[0] - left[0]),
      n = (right[j] - a[j]) / (right[0] - a[0])
    return a[j] + (b[j] - a[j]) * t * t * (3 - 2 * t) + step * t * (1 - t) * (m * (1 - t) - n * t)
  }
  return { width: interpolate(1), depth: interpolate(2), temple: interpolate(3) }
}

export function visitorGeometry() {
  const coords: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    eye: number[] = [],
    index: number[] = []
  function vertex(
    x: number,
    y: number,
    z: number,
    value: number,
    hair = 0,
    gloss = 1,
    u = 2,
    above = -10,
    below = -10,
  ) {
    coords.push(x, y, z)
    uv.push(x, y)
    color.push(value, hair, gloss)
    eye.push(u, above, below)
  }
  function grid(w: number, h: number) {
    const start = coords.length / 3
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const a = start + j * (w + 1) + i,
          b = a + w + 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
  }

  // The same curved boundaries shape the eyelids and clip the eye shader.
  grid(152, 211)
  for (let j = 0; j <= 211; j++) {
    const y = j - 105
    const { width, depth, temple } = section(y)
    for (let i = 0; i <= 152; i++) {
      const t = i / 76 - 1,
        x = t * width,
        a = Math.abs(x),
        side = Math.sign(x)
      let z = depth - (depth - temple) * (1 - Math.sqrt(1 - t * t)) * (0.59 + 0.41 * t * t)
      let value = 1,
        gloss = 1

      const u = (a - 31.6 - side * 0.3) / 14.9,
        arch = Math.max(0, 1 - u * u)
      const eyeline = 1.35 + u * 1.35 + side * 0.38
      const above = eyeline + 5.15 * arch ** 0.74 * (1 - 0.21 * u) - y
      const below = y - eyeline + 4.68 * arch ** 0.81 * (1 + 0.14 * u)
      const socket = bell(u * 0.76) * bell((y - 3) / 12)
      const orbit = bell(u * 0.98) * bell((y - 1) / 9)
      const eyelid = bell(u * 0.9)
      z -= 8.4 * socket
      z +=
        6.8 * orbit + eyelid * (1.46 * bell((above + 1.6) / 1.95) + 0.94 * bell((below + 1.4) / 1.95))
      z -= 1.2 * eyelid * bell((above + 5) / 1.65)
      z += 1.4 * eyelid * bell((below + 6.6) / 3.4)
      value *= 1 - 0.53 * socket - 0.15 * eyelid * bell((below + 9) / 3)
      value *= 1 - 0.39 * eyelid * bell((above + 4.8) / 1.55)

      // Brow arch, cheek and hollow below the zygomatic bone.
      const brow =
        17 + 2.6 * bell((a - 37) / 11) - 0.046 * (a - 32) - 0.025 * (a - 32) ** 2 + side * 0.66
      const browEnd = clamp((a - 8) / 9) * clamp((55 - a) / 12)
      z += 4.5 * bell((a - 28) / 21) * bell((y - brow + 1) / 7)
      z +=
        6.8 * bell((a - 41) / 18) * bell((y + 16) / 12) -
        3.7 * bell((a - 48) / 12) * bell((y + 40) / 18)
      const browHair =
        browEnd * bell((y - brow + 0.31 * Math.sin(x * 2.8 + y)) / (2.7 + 1.1 * bell((a - 18) / 8)))

      // Bridge, nasal tip, alae, columella and recessed nares.
      const center = x + 0.65 * bell((y + 26) / 20)
      z += 5 * bell(x / 10) * bell((y - 12) / 15) + 17 * bell(center / 7.8) * bell((y + 12) / 21)
      z +=
        15.1 * bell(center / 9.6) * bell((y + 26) / 8.6) +
        7.2 * bell((a - 12.5) / 5.1) * bell((y + 30) / 5.6)
      z += 5.7 * bell(center / 3.7) * bell((y + 33) / 4.1)
      const nostril = bell((a - 9.9) / 4.25) * bell((y + 33 - 0.19 * (a - 10)) / 1.82)
      z -= 4.2 * nostril
      value *= (1 - 0.96 * nostril) * (1 - 0.57 * bell((y + 34) / 3.9) * bell(a / 16))
      value *= 1 - 0.52 * bell((x - 11) / 6.7) * bell((y + 14) / 15)
      const fold = bell((a - 16 + 0.48 * (y + 30)) / 2.35) * bell((y + 40) / 12)
      z -= 0.94 * fold
      value *= 1 - 0.18 * fold

      // Philtrum, Cupid's bow, parted lips and the groove above the chin.
      const seam =
        y + 55.5 - 1.12 * bell((a - 6) / 3.6) + 0.75 * bell(x / 3) + 1.65 * (a / 24) ** 2 - 0.013 * x
      const lipWidth = clamp(1 - (a / 25.3) ** 2)
      const upper = bell((seam - 3.1 * lipWidth) / (1.3 + 2.5 * lipWidth))
      const lower = bell((seam + 4.2 * lipWidth) / (1.5 + 3.3 * lipWidth))
      const part = bell(seam / 1.28) * clamp((26 - a) / 3.8)
      z += 5 * bell(x / 23) * bell((y + 48) / 18) + 1.44 * bell((a - 3.3) / 1.99) * bell((y + 43) / 6.6)
      z += (4.4 * upper + 5.8 * lower) * lipWidth - 2.18 * part
      z += 6.1 * bell(x / 22) * bell((y + 81) / 12) - 2.25 * bell(x / 16) * bell((y + 67.5) / 4.6)
      value *= (1 - lipWidth * (0.39 * upper + 0.24 * lower)) * (1 - 0.9 * part)
      value *= 1 - 0.39 * bell(x / 16) * bell((y + 67.5) / 4.6)
      gloss += 0.8 * lower * lipWidth

      // A swept, irregular hairline tapering to the temples.
      const line =
        62 +
        0.053 * x +
        4.7 * bell((a - 32) / 14) -
        5.1 * bell((x + 7) / 18) -
        0.058 * Math.max(0, a - 40) ** 2
      const templeEdge = 61.8 - 0.055 * (y - 13) + 1.6 * Math.sin(0.14 * y)
      const roots = Math.max((y - line) / 5, Math.min((a - templeEdge) / 3, (y + 11) / 5))
      const lock =
        0.46 * Math.sin(x * 0.41 - y * 0.14) +
        0.31 * Math.cos(x * 0.91 - y * 0.34) +
        0.19 * Math.sin(x * 1.82)
      const hair = clamp(roots + 0.37 * lock)
      z += hair * (4.9 + 2.6 * lock)
      z += clamp((y - 54) / 18) * 3.4 * bell((x + 22) / 19)
      const crown = clamp((y - 79) / 24)
      const rise = crown * (0.97 * lock - 2.1 * t)
      vertex(x, y + rise, z, value, Math.max(hair, browHair), gloss, u, above, below)
    }
  }

  // Pinnae behind the temples, with a raised helix and recessed concha.
  for (const sign of [-1, 1]) {
    grid(18, 44)
    for (let j = 0; j <= 44; j++)
      for (let i = 0; i <= 18; i++) {
        const v = j / 22 - 1,
          u = i / 9 - 1
        const r = Math.sqrt(1 - v * v)
        const x = sign * (68 + v * 3) + 11 * r * u
        const helix = bell((Math.hypot(u * r, v) - 0.81) / 0.13)
        vertex(
          x,
          -7 + v * 30,
          -19 + 4 * helix - 5 * bell(u / 0.51) * bell(v / 0.47),
          0.42 + 0.3 * helix,
        )
      }
  }
  // Neck and shoulders recede into shadow below the jaw.
  grid(40, 26)
  for (let j = 0; j <= 26; j++)
    for (let i = 0; i <= 40; i++) {
      const y = -161 + j * 4,
        t = i / 20 - 1
      const x = t * (43 + 94 * clamp((-y - 102) / 55) ** 1.6)
      const tendon = bell((Math.abs(x) - 0.39 * (y + 165)) / 5)
      const z = -22 + 21 * Math.sqrt(1 - t * t) + 4 * tendon
      vertex(x, y, z, (0.22 + 0.1 * tendon) * clamp((-y - 79) / 28) * clamp((y + 150) / 39), 0, 0.12)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('pigment', new T.Float32BufferAttribute(color, 3))
  geometry.setAttribute('opening', new T.Float32BufferAttribute(eye, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

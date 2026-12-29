import * as T from 'three'

// Horizontal sections from the poll to the jaw: height, half-width, front, back.
type Section = [number, number, number, number]
const head: Section[] = [
  [0.82, 0.001, 0.41, 0.41],
  [0.8, 0.24, 0.61, 0.16],
  [0.747, 0.4, 0.72, 0.035],
  [0.61, 0.54, 0.8, 0.0],
  [0.47, 0.57, 0.84, 0.005],
  [0.35, 0.54, 0.86, 0.02],
  [0.275, 0.535, 0.87, 0.035],
  [0.21, 0.525, 0.88, 0.055],
  [0.14, 0.505, 0.89, 0.08],
  [0.04, 0.504, 0.905, 0.11],
  [-0.1, 0.507, 0.94, 0.14],
  [-0.27, 0.451, 0.985, 0.19],
  [-0.43, 0.378, 1.03, 0.28],
  [-0.56, 0.337, 1.07, 0.39],
  [-0.64, 0.343, 1.132, 0.47],
  [-0.73, 0.377, 1.184, 0.53],
  [-0.8, 0.384, 1.204, 0.57],
  [-0.87, 0.365, 1.19, 0.625],
  [-0.916, 0.339, 1.157, 0.65],
  [-0.953, 0.305, 1.081, 0.675],
  [-0.994, 0.295, 1.094, 0.695],
  [-1.057, 0.235, 1.056, 0.725],
  [-1.102, 0.001, 0.89, 0.89],
]

const neck: Section[] = [
  [0.79, 0.02, 0.13, -0.12],
  [0.68, 0.45, 0.32, -0.24],
  [0.33, 0.617, 0.43, -0.28],
  [-0.025, 0.652, 0.48, -0.3],
  [-0.37, 0.56, 0.54, -0.28],
  [-0.665, 0.47, 0.64, -0.25],
  [-0.92, 0.318, 0.565, -0.22],
  [-1.124, 0.167, 0.263, -0.21],
  [-1.198, 0.02, -0.09, -0.24],
]

// Keep extra rings at the eyelids, nostrils and upper lip, not the back of the neck.
function section(profile: Section[], t: number, key: number) {
  const split = t * (profile.length - 1)
  const i = Math.min(Math.floor(split), profile.length - 2)
  const a = profile[Math.max(0, i - 1)][key]
  const b = profile[i][key]
  const c = profile[i + 1][key]
  const d = profile[Math.min(profile.length - 1, i + 2)][key]
  const s = split - i
  const m0 = (c - a) * 0.5
  const m1 = (d - b) * 0.5
  return b + s * (m0 + s * (3 * (c - b) - 2 * m0 - m1 + s * (2 * (b - c) + m0 + m1)))
}

const band = (x: number) => Math.exp(-x * x)

// All surfaces are indexed into one casting. UV stores cavity occlusion and
// finish (negative for burnished eyes, positive for the striated horns).
class Casting {
  private positions: number[] = []
  private finish: number[] = []
  private indices: number[] = []

  point(x: number, y: number, z: number, light: number, finish = 0) {
    this.positions.push(x, y, z)
    this.finish.push(light, finish)
  }

  rings(rows: number, sides: number, winding: number, row: (v: number) => void) {
    const start = this.positions.length / 3
    for (let i = 0; i <= rows; i++) {
      row(i / rows)
      if (i === rows) break
      const base = start + i * sides
      for (let j = 0; j < sides; j++) {
        const a = base + j
        const b = base + ((j + 1) % sides)
        if (winding > 0) this.indices.push(a, a + sides, b, b, a + sides, b + sides)
        else this.indices.push(a, b, a + sides, b, b + sides, a + sides)
      }
    }
  }

  mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.finish, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

function face(cast: Casting) {
  const front = 104
  const back = 16
  cast.rings((head.length - 1) * 5, front + back, 1, (v) => {
    const y = section(head, v, 0)
    const width = section(head, v, 1)
    const tip = section(head, v, 2)
    const depth = (tip - section(head, v, 3)) * 0.5
    for (let i = 0; i < front + back; i++) {
      const u = i < front ? i / front : 1 + (i - front) / back
      const angle = (u - 0.5) * Math.PI
      const a = Math.abs(angle)
      const c = Math.cos(angle)
      let sculpt = 0
      let light = 1
      let finish = 0
      if (y > -0.71 && a < 2) {
        // Frontal bone, split brow and angular cheek planes above the masseter.
        const brow = band((y - 0.313 - (a - 0.82) * 0.135) / 0.092) * band((a - 0.915) / 0.475)
        const crest = band((a - 0.39 - y * 0.46) / 0.17) * band((y - 0.09) / 0.45)
        const cheek = band((a - 1.08 - y * 0.93) / 0.21) * band((y + 0.075) / 0.16)
        const jowl = band((a - 1.37 + y * 0.53) / 0.39) * band((y + 0.24) / 0.21)
        const ridge = a - 0.65 - y * 0.41 - 0.067 * Math.sin(11 * y)
        const flank = band(ridge / 0.14) * band((y + 0.135) / 0.253)
        const vein = band((ridge + 0.065 + Math.sin(19 * y) * 0.047) / 0.044)
        const furrow = band(a / 0.125) * band((y - 0.46) / 0.235)
        sculpt += 0.084 * brow + 0.036 * crest + 0.038 * cheek - 0.037 * flank - 0.026 * furrow
        sculpt += 0.021 * jowl + 0.009 * vein * band((y + 0.2) / 0.22)
        light -= 0.32 * flank + 0.23 * furrow

        // A recessed lateral eye with a sloping upper lid and tear duct.
        const x = (a - 0.983) / 0.216
        const h = y - 0.204 - x * 0.012
        const lid = Math.sqrt(x * x + (h / (h > 0 ? 0.053 : 0.041)) ** 2) + 0.135 * Math.abs(x)
        const socket = band(x * 0.635) * band(h / 0.095)
        const edge = band((lid - 1.245) / 0.295)
        const eye = 1 - T.MathUtils.smoothstep(lid, 0.62, 1.025)
        sculpt += 0.046 * band(lid * 1.15) + 0.031 * edge - 0.06 * socket
        light *= (1 - 0.38 * socket) * (1 - 0.81 * band((lid - 0.887) / 0.18))
        finish = -eye * (1 + band((x + 0.27) / 0.27) * band((h - 0.009) / 0.013))

        // Shallow chisel lines follow the whorl of hair at the poll.
        const wave = 24 * y + 5.4 * angle
        const curl = Math.sin(38 * angle + 2.2 * Math.sin(wave)) + 0.65 * Math.cos(wave * 2)
        const locks = band((y - 0.607) / 0.202) * band(a / 0.87)
        sculpt += 0.012 * locks * curl
        light *= 1 - locks * (0.22 - 0.145 * curl)
      }
      if (y < -0.465 && a < 1.95) {
        // Hollow nares flare into a rolled outer rim above the split muzzle.
        const x = (a - 0.689) / 0.298
        const h = (y + 0.756 - x * 0.046) / 0.06
        const r = Math.sqrt(x * x + (h + 0.136 * x * x) ** 2)
        const hollow = 1 - T.MathUtils.smoothstep(r, 0.65, 1.09)
        const rim = band((r - 1.26) / 0.32)
        const cleft = band(a / 0.069) * band((y + 0.835) / 0.12)
        const lip = band((y + 0.953) / 0.019)
        const fold = band((y + 0.596 + 0.029 * Math.cos(3.6 * angle)) / 0.032) * band(a / 1.3)
        sculpt += 0.026 * rim - 0.05 * hollow - 0.013 * cleft - 0.013 * fold
        light *= (1 - 0.985 * hollow) * (1 - 0.46 * cleft) * (1 - 0.9 * lip) * (1 - 0.24 * fold)
      }
      const mouth = band((y + 0.946) / 0.102) * 0.031 * (1 - c)
      const z = tip - depth * (1 - c) + sculpt * c
      cast.point((width + sculpt) * Math.sin(angle), y + mouth, z, light, finish)
    }
  })
}

function throat(cast: Casting) {
  const sides = 56
  cast.rings(24, sides, 1, (v) => {
    const y = section(neck, v, 0)
    const width = section(neck, v, 1)
    const front = section(neck, v, 2)
    const back = section(neck, v, 3)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const fold = Math.sin(17 * a + 3.2 * y) * 0.5 + Math.sin(9 * a - 3 * y) * 0.5
      const z = back + (front - back) * (0.5 + 0.5 * Math.cos(a))
      cast.point(Math.sin(a) * width * (1 + 0.044 * fold), y, z, 0.42 + 0.15 * fold)
    }
  })
}

function ear(cast: Casting, side: number) {
  const sides = 22
  cast.rings(22, sides, side, (v) => {
    const leaf = Math.sin(Math.PI * v) ** 0.65
    const x = 0.415 + 0.644 * v
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2
      const y = Math.sin(angle)
      const hollow = Math.max(0, Math.cos(angle)) ** 4
      const fold = 0.088 * Math.cos(angle) - 0.146 * hollow
      const z = 0.325 - 0.076 * v + leaf * (fold + y * 0.043)
      const height = 0.33 - 0.215 * v + leaf * (0.053 + 0.153 * y)
      cast.point(side * x, height, z, 0.95 - 0.49 * hollow)
    }
  })
}

function horn(cast: Casting, side: number) {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0.36, 0.572, 0.37),
    new T.Vector3(0.637, 0.531, 0.4),
    new T.Vector3(0.929, 0.599, 0.424),
    new T.Vector3(1.17, 0.777, 0.504),
    new T.Vector3(1.279, 1.048, 0.684),
    new T.Vector3(1.154, 1.367, 0.999),
  ])
  const p = new T.Vector3()
  const tangent = new T.Vector3()
  const up = new T.Vector3()
  const binormal = new T.Vector3()
  const sides = 18
  cast.rings(46, sides, side, (v) => {
    curve.getPoint(v, p)
    curve.getTangent(v, tangent)
    up.set(-tangent.y, tangent.x, 0).normalize()
    binormal.crossVectors(up, tangent)
    const collar = band((v - 0.196) / 0.041)
    const radius = 0.204 * (1 - v) ** 0.822 + 0.019 * collar + 0.0004
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2
      const ridge = Math.sin(97 * v + 0.67 * Math.cos(3 * angle) + 2 * Math.sin(v * 11))
      const r = radius * (1 + 0.027 * ridge * (1 - v))
      const a = Math.cos(angle) * r
      const b = Math.sin(angle) * r
      const x = p.x + up.x * a + binormal.x * b
      const y = p.y + up.y * a + binormal.y * b
      const z = p.z + up.z * a + binormal.z * b
      const light = 1 - 0.37 * band((v - 0.152) / 0.05) + 0.07 * ridge * (1 - v)
      cast.point(x * side, y, z, light, 1)
    }
  })
}

export function bullRelief() {
  const cast = new Casting()
  face(cast)
  throat(cast)
  for (const side of [-1, 1]) {
    ear(cast, side)
    horn(cast, side)
  }
  return cast.mesh()
}

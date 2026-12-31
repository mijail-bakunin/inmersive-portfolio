import * as T from 'three'
import { rng } from '@/lib/math'

type Point = readonly [number, number]
type Curve = readonly [Point, Point, Point, Point]
type Bundle = readonly [Curve, Curve, number]

// Curves follow the features of the supplied sculpture in image coordinates.
// Paired curves bound each muscle; the fibers interpolate between them.
const bundles: readonly Bundle[] = [
  // Frontalis
  [
    [
      [0.36, 0.32],
      [0.39, 0.35],
      [0.39, 0.39],
      [0.43, 0.425],
    ],
    [
      [0.49, 0.3],
      [0.48, 0.35],
      [0.48, 0.4],
      [0.46, 0.423],
    ],
    32,
  ],
  [
    [
      [0.51, 0.3],
      [0.51, 0.35],
      [0.52, 0.39],
      [0.53, 0.412],
    ],
    [
      [0.72, 0.31],
      [0.68, 0.35],
      [0.63, 0.39],
      [0.59, 0.416],
    ],
    40,
  ],
  // Temporalis and masseter
  [
    [
      [0.25, 0.4],
      [0.22, 0.45],
      [0.23, 0.49],
      [0.26, 0.53],
    ],
    [
      [0.33, 0.39],
      [0.29, 0.44],
      [0.28, 0.49],
      [0.27, 0.53],
    ],
    20,
  ],
  [
    [
      [0.76, 0.37],
      [0.83, 0.4],
      [0.88, 0.45],
      [0.86, 0.5],
    ],
    [
      [0.81, 0.36],
      [0.88, 0.4],
      [0.91, 0.46],
      [0.87, 0.52],
    ],
    22,
  ],
  [
    [
      [0.25, 0.54],
      [0.24, 0.61],
      [0.27, 0.7],
      [0.34, 0.74],
    ],
    [
      [0.31, 0.55],
      [0.31, 0.63],
      [0.34, 0.69],
      [0.37, 0.73],
    ],
    32,
  ],
  [
    [
      [0.83, 0.51],
      [0.86, 0.6],
      [0.83, 0.69],
      [0.76, 0.75],
    ],
    [
      [0.89, 0.52],
      [0.91, 0.62],
      [0.86, 0.72],
      [0.79, 0.76],
    ],
    34,
  ],
  // Orbicularis oculi, above and below the eyes
  [
    [
      [0.25, 0.48],
      [0.28, 0.43],
      [0.36, 0.42],
      [0.43, 0.47],
    ],
    [
      [0.26, 0.48],
      [0.31, 0.45],
      [0.37, 0.44],
      [0.43, 0.48],
    ],
    20,
  ],
  [
    [
      [0.26, 0.49],
      [0.3, 0.55],
      [0.38, 0.54],
      [0.43, 0.49],
    ],
    [
      [0.27, 0.49],
      [0.31, 0.52],
      [0.38, 0.52],
      [0.42, 0.48],
    ],
    22,
  ],
  [
    [
      [0.57, 0.46],
      [0.61, 0.4],
      [0.72, 0.39],
      [0.79, 0.44],
    ],
    [
      [0.58, 0.46],
      [0.64, 0.43],
      [0.73, 0.42],
      [0.79, 0.45],
    ],
    25,
  ],
  [
    [
      [0.58, 0.47],
      [0.64, 0.51],
      [0.73, 0.5],
      [0.8, 0.45],
    ],
    [
      [0.59, 0.46],
      [0.65, 0.49],
      [0.73, 0.48],
      [0.79, 0.45],
    ],
    24,
  ],
  // Nasal tendons
  [
    [
      [0.47, 0.43],
      [0.46, 0.5],
      [0.46, 0.56],
      [0.44, 0.6],
    ],
    [
      [0.49, 0.43],
      [0.49, 0.51],
      [0.49, 0.57],
      [0.46, 0.6],
    ],
    15,
  ],
  [
    [
      [0.51, 0.42],
      [0.51, 0.5],
      [0.53, 0.57],
      [0.56, 0.6],
    ],
    [
      [0.53, 0.43],
      [0.54, 0.5],
      [0.55, 0.56],
      [0.57, 0.59],
    ],
    15,
  ],
  // Zygomaticus and buccinator
  [
    [
      [0.27, 0.51],
      [0.31, 0.55],
      [0.37, 0.61],
      [0.44, 0.66],
    ],
    [
      [0.3, 0.5],
      [0.35, 0.54],
      [0.41, 0.6],
      [0.46, 0.65],
    ],
    30,
  ],
  [
    [
      [0.29, 0.55],
      [0.32, 0.59],
      [0.37, 0.65],
      [0.43, 0.68],
    ],
    [
      [0.34, 0.54],
      [0.37, 0.59],
      [0.42, 0.63],
      [0.46, 0.66],
    ],
    28,
  ],
  [
    [
      [0.82, 0.49],
      [0.77, 0.54],
      [0.7, 0.61],
      [0.63, 0.66],
    ],
    [
      [0.85, 0.51],
      [0.79, 0.57],
      [0.72, 0.63],
      [0.65, 0.68],
    ],
    35,
  ],
  [
    [
      [0.78, 0.52],
      [0.73, 0.56],
      [0.68, 0.6],
      [0.61, 0.65],
    ],
    [
      [0.8, 0.55],
      [0.74, 0.59],
      [0.69, 0.64],
      [0.64, 0.67],
    ],
    24,
  ],
  // Orbicularis oris and mentalis
  [
    [
      [0.41, 0.69],
      [0.47, 0.64],
      [0.53, 0.64],
      [0.65, 0.68],
    ],
    [
      [0.42, 0.7],
      [0.49, 0.67],
      [0.55, 0.67],
      [0.65, 0.69],
    ],
    27,
  ],
  [
    [
      [0.42, 0.7],
      [0.47, 0.75],
      [0.58, 0.75],
      [0.65, 0.69],
    ],
    [
      [0.43, 0.7],
      [0.49, 0.73],
      [0.58, 0.72],
      [0.64, 0.69],
    ],
    26,
  ],
  [
    [
      [0.46, 0.75],
      [0.47, 0.78],
      [0.49, 0.8],
      [0.52, 0.82],
    ],
    [
      [0.61, 0.74],
      [0.61, 0.78],
      [0.59, 0.81],
      [0.56, 0.83],
    ],
    30,
  ],
  // Sternocleidomastoid
  [
    [
      [0.32, 0.76],
      [0.35, 0.83],
      [0.4, 0.91],
      [0.45, 0.98],
    ],
    [
      [0.36, 0.77],
      [0.39, 0.85],
      [0.43, 0.92],
      [0.47, 0.98],
    ],
    24,
  ],
  [
    [
      [0.76, 0.75],
      [0.7, 0.83],
      [0.65, 0.91],
      [0.6, 0.99],
    ],
    [
      [0.8, 0.76],
      [0.74, 0.85],
      [0.69, 0.93],
      [0.63, 0.99],
    ],
    25,
  ],
]

function interpolate(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export function facialAnatomyTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create the facial anatomy texture')
  ctx.scale(canvas.width, canvas.height)
  const random = rng(918)
  for (const [a, b, fibers] of bundles) {
    ctx.beginPath()
    ctx.moveTo(...a[0])
    ctx.bezierCurveTo(...a[1], ...a[2], ...a[3])
    ctx.lineTo(...b[3])
    ctx.bezierCurveTo(...b[2], ...b[1], ...b[0])
    ctx.closePath()
    const middleA = interpolate(interpolate(a[0], a[1], 0.75), interpolate(a[2], a[3], 0.25), 0.5)
    const middleB = interpolate(interpolate(b[0], b[1], 0.75), interpolate(b[2], b[3], 0.25), 0.5)
    const shade = ctx.createLinearGradient(...middleA, ...middleB)
    shade.addColorStop(0, 'rgba(150,91,70,0)')
    shade.addColorStop(0.16, 'rgba(150,91,70,.65)')
    shade.addColorStop(0.5, 'rgba(167,111,83,.86)')
    shade.addColorStop(0.84, 'rgba(140,78,62,.65)')
    shade.addColorStop(1, 'rgba(150,91,70,0)')
    ctx.fillStyle = shade
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let i = 0; i < fibers; i++) {
      const t = (i + 0.25 + random() * 0.5) / fibers
      const points: Curve = [
        interpolate(a[0], b[0], t),
        interpolate(a[1], b[1], t),
        interpolate(a[2], b[2], t),
        interpolate(a[3], b[3], t),
      ]
      ctx.beginPath()
      ctx.moveTo(...points[0])
      ctx.bezierCurveTo(...points[1], ...points[2], ...points[3])
      const edgeFade = Math.sin(t * Math.PI)
      ctx.strokeStyle = `rgba(60,36,29,${(0.23 + random() * 0.22) * edgeFade})`
      ctx.lineWidth = 0.0013 + random() * 0.0008
      ctx.stroke()
      ctx.save()
      ctx.translate(0.0008, -0.0004)
      ctx.beginPath()
      ctx.moveTo(...points[0])
      ctx.bezierCurveTo(...points[1], ...points[2], ...points[3])
      ctx.strokeStyle = `rgba(235,210,181,${(0.35 + random() * 0.3) * edgeFade})`
      ctx.lineWidth = 0.0008 + random() * 0.0005
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  return texture
}

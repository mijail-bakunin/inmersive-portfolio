import * as T from 'three'
import { rng } from '@/lib/math'

type Point = readonly [number, number]
type Curve = readonly [Point, Point, Point, Point]
type Bundle = readonly [Curve, Curve, number]

// Curves follow the features of the supplied sculpture in image coordinates.
// Paired curves bound each muscle; the fibers interpolate between them.
const bundles: readonly Bundle[] = [
  // Frontalis
  [[[.36,.32],[.39,.35],[.39,.39],[.43,.425]], [[.49,.30],[.48,.35],[.48,.40],[.46,.423]], 32],
  [[[.51,.30],[.51,.35],[.52,.39],[.53,.412]], [[.72,.31],[.68,.35],[.63,.39],[.59,.416]], 40],
  // Temporalis and masseter
  [[[.25,.40],[.22,.45],[.23,.49],[.26,.53]], [[.33,.39],[.29,.44],[.28,.49],[.27,.53]], 20],
  [[[.76,.37],[.83,.40],[.88,.45],[.86,.50]], [[.81,.36],[.88,.40],[.91,.46],[.87,.52]], 22],
  [[[.25,.54],[.24,.61],[.27,.70],[.34,.74]], [[.31,.55],[.31,.63],[.34,.69],[.37,.73]], 32],
  [[[.83,.51],[.86,.60],[.83,.69],[.76,.75]], [[.89,.52],[.91,.62],[.86,.72],[.79,.76]], 34],
  // Orbicularis oculi, above and below the eyes
  [[[.25,.48],[.28,.43],[.36,.42],[.43,.47]], [[.26,.48],[.31,.45],[.37,.44],[.43,.48]], 20],
  [[[.26,.49],[.30,.55],[.38,.54],[.43,.49]], [[.27,.49],[.31,.52],[.38,.52],[.42,.48]], 22],
  [[[.57,.46],[.61,.40],[.72,.39],[.79,.44]], [[.58,.46],[.64,.43],[.73,.42],[.79,.45]], 25],
  [[[.58,.47],[.64,.51],[.73,.50],[.80,.45]], [[.59,.46],[.65,.49],[.73,.48],[.79,.45]], 24],
  // Nasal tendons
  [[[.47,.43],[.46,.50],[.46,.56],[.44,.60]], [[.49,.43],[.49,.51],[.49,.57],[.46,.60]], 15],
  [[[.51,.42],[.51,.50],[.53,.57],[.56,.60]], [[.53,.43],[.54,.50],[.55,.56],[.57,.59]], 15],
  // Zygomaticus and buccinator
  [[[.27,.51],[.31,.55],[.37,.61],[.44,.66]], [[.30,.50],[.35,.54],[.41,.60],[.46,.65]], 30],
  [[[.29,.55],[.32,.59],[.37,.65],[.43,.68]], [[.34,.54],[.37,.59],[.42,.63],[.46,.66]], 28],
  [[[.82,.49],[.77,.54],[.70,.61],[.63,.66]], [[.85,.51],[.79,.57],[.72,.63],[.65,.68]], 35],
  [[[.78,.52],[.73,.56],[.68,.60],[.61,.65]], [[.80,.55],[.74,.59],[.69,.64],[.64,.67]], 24],
  // Orbicularis oris and mentalis
  [[[.41,.69],[.47,.64],[.53,.64],[.65,.68]], [[.42,.70],[.49,.67],[.55,.67],[.65,.69]], 27],
  [[[.42,.70],[.47,.75],[.58,.75],[.65,.69]], [[.43,.70],[.49,.73],[.58,.72],[.64,.69]], 26],
  [[[.46,.75],[.47,.78],[.49,.80],[.52,.82]], [[.61,.74],[.61,.78],[.59,.81],[.56,.83]], 30],
  // Sternocleidomastoid
  [[[.32,.76],[.35,.83],[.40,.91],[.45,.98]], [[.36,.77],[.39,.85],[.43,.92],[.47,.98]], 24],
  [[[.76,.75],[.70,.83],[.65,.91],[.60,.99]], [[.80,.76],[.74,.85],[.69,.93],[.63,.99]], 25],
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
    const middleA = interpolate(interpolate(a[0], a[1], .75), interpolate(a[2], a[3], .25), .5)
    const middleB = interpolate(interpolate(b[0], b[1], .75), interpolate(b[2], b[3], .25), .5)
    const shade = ctx.createLinearGradient(...middleA, ...middleB)
    shade.addColorStop(0, 'rgba(150,91,70,0)')
    shade.addColorStop(.16, 'rgba(150,91,70,.65)')
    shade.addColorStop(.5, 'rgba(167,111,83,.86)')
    shade.addColorStop(.84, 'rgba(140,78,62,.65)')
    shade.addColorStop(1, 'rgba(150,91,70,0)')
    ctx.fillStyle = shade
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (let i = 0; i < fibers; i++) {
      const t = (i + .25 + random() * .5) / fibers
      const points: Curve = [
        interpolate(a[0], b[0], t), interpolate(a[1], b[1], t),
        interpolate(a[2], b[2], t), interpolate(a[3], b[3], t),
      ]
      ctx.beginPath()
      ctx.moveTo(...points[0])
      ctx.bezierCurveTo(...points[1], ...points[2], ...points[3])
      const edgeFade = Math.sin(t * Math.PI)
      ctx.strokeStyle = `rgba(60,36,29,${(.23 + random() * .22) * edgeFade})`
      ctx.lineWidth = .0013 + random() * .0008
      ctx.stroke()
      ctx.save()
      ctx.translate(.0008, -.0004)
      ctx.beginPath()
      ctx.moveTo(...points[0])
      ctx.bezierCurveTo(...points[1], ...points[2], ...points[3])
      ctx.strokeStyle = `rgba(235,210,181,${(.35 + random() * .3) * edgeFade})`
      ctx.lineWidth = .0008 + random() * .0005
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

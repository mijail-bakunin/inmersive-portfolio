import {
  passageHeading,
  passagePoint,
  passageProgress,
  rimApproach,
  rimZ,
  handRest,
} from './labPath.ts'

export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function smooth(x: number) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
export const room = {
  city: 0,
  labyrinth: 1,
  entrance: 2,
  human: 3,
  gallery: 4,
  machine: 5,
  exit: 6,
} as const
export const lastStop = room.exit
export const stops = Array.from({ length: lastStop + 1 }, (_, i) => i)
const cityWeight = 2.6
const labyrinthWeight = 12
const journeyWeight = cityWeight + labyrinthWeight + lastStop - 2
export const journeyVh = Math.round(journeyWeight * 100)
export function positionFromProgress(progress: number) {
  const d = clamp(progress) * journeyWeight
  if (d <= cityWeight) return d / cityWeight
  if (d <= cityWeight + labyrinthWeight) return 1 + (d - cityWeight) / labyrinthWeight
  return 2 + d - (cityWeight + labyrinthWeight)
}
export function progressFromPosition(position: number) {
  const p = clamp(position / lastStop) * lastStop
  const d =
    p <= 1
      ? p * cityWeight
      : p < 2
        ? cityWeight + (p - 1) * labyrinthWeight
        : cityWeight + labyrinthWeight + p - 2
  return d / journeyWeight
}
export const cinemaSpan = 0.78
export const cinemaSeconds = 20
export const gate = 0.285
export function transition(p: number, reduced = false) {
  const position = clamp(p / lastStop) * lastStop
  const index = Math.min(Math.floor(position), lastStop - 1),
    t = position - index
  const opening = index === room.city
  const blend = reduced
    ? Number(t >= (opening ? 0.89 : index === room.labyrinth ? 0.83 : 0.5))
    : opening
      ? smooth((t - 0.78) / 0.12)
      : index === room.labyrinth
        ? smooth((t - 0.875) / 0.063)
        : smooth((t - gate) / (1 - 2 * gate))
  const active = reduced
    ? index + blend
    : opening
      ? Number(t >= 0.89)
      : index === room.labyrinth
        ? position >= 1.98
          ? room.entrance
          : room.labyrinth
        : Math.round(position)
  return { index, t, blend, active, energy: 4 * blend * (1 - blend) }
}
// Keep short gestures in the current shot. Only finish a cut if two rooms are visible.
export function landing(p: number, direction: number) {
  // The labyrinth is a traversable shot. Leave its scroll position under
  // the visitor's control in either direction.
  if (p > 0.78 && p < room.entrance) return p
  if (p > 0 && p < 1) {
    if (p <= 0.78) return p
    return direction > 0 ? 1 : direction < 0 ? 0.78 : Math.round(p)
  }
  const rest = Math.round(p)
  if (Math.abs(p - rest) <= gate) return p
  return direction > 0 ? Math.ceil(p) : direction < 0 ? Math.floor(p) : rest
}

// Rig order: truck, pedestal, dolly, tilt, pan, vertical field of view.
// Incoming / outgoing deltas are relative to each resting composition.
type Pose = [number, number, number, number, number, number]
type Shot = { base: Pose; enter: Pose; leave: Pose; pickup: Pose; phone: Pose; duration: number }
export const shots: Shot[] = [
  {
    base: [8, 20, 54, 0.015, 0.24, 45],
    enter: [0, 0, 0, 0, 0, 0],
    leave: [0, 0, 0, 0, 0, 0],
    pickup: [0, 0, 0, 0, 0, 0],
    phone: [0, 0, 0, 0, 0, 8],
    duration: 3.2,
  },
  {
    base: [0, 1.84, 40, 0.04, 0, 50],
    enter: [0, 0, 1, 0, 0, 0],
    leave: [0, 0, -2, 0, 0, 0],
    pickup: [0, 0, 1, 0, 0, 0],
    phone: [0, 0, 0, 0, 0, 5],
    duration: 1,
  },
  {
    base: [0, 1.84, 12, 0.125, 0, 52],
    enter: [0, 0, 0, 0, 0, 0],
    leave: [3.1, 1.48, -6.3, -0.102, -0.156, -9],
    pickup: [-1.14, -0.55, 2.5, 0.06, -0.055, 1.5],
    phone: [3.48, 0, 0, -0.227, 0, 6],
    duration: 2.35,
  },
  {
    base: [0, 3.7, 10, 0, 0, 43],
    enter: [1.26, 0.96, 2.7, -0.06, -0.063, 6],
    leave: [3.57, 0.61, -3.45, -0.024, 0.16, -6],
    pickup: [1.24, 0.35, -0.9, -0.046, 0.063, 3],
    phone: [2.6, 0, 0, -0.085, 0, 6],
    duration: 2.15,
  },
  {
    base: [0, 3.15, 12, 0.035, 0, 49],
    enter: [-4.9, 1.85, -3.15, -0.16, -0.18, 5],
    leave: [5.25, -1.9, -4.3, 0.22, 0.105, 3],
    pickup: [-1.12, -0.44, 1.8, 0.042, -0.069, -2],
    phone: [0, 0, 0, 0, 0, 10],
    duration: 1.65,
  },
  {
    base: [2.39, 3.13, 32, -0.137, 0, 62],
    enter: [-0.69, 2.4, 20, -0.158, -0.062, 7],
    leave: [1.26, 0.48, -21.32, 0.19, 0.128, -8],
    pickup: [-0.44, 0.94, 3.0, -0.115, -0.046, 3],
    phone: [0, 1, 0, -0.198, 0, 5],
    duration: 2.35,
  },
  {
    base: [0, 1.86, 12, 0.12, 0, 50],
    enter: [3.3, -1.1, 7.6, -0.013, 0, -7],
    leave: [0, 0, 0, 0, 0, 0],
    pickup: [1.47, 0.49, 3.9, -0.035, 0.052, -3.2],
    phone: [3.2, 0, 0, -0.188, 0, 16],
    duration: 2.45,
  },
]
// A continuous path from the skyline into the canyon and down to the maze.
const cityPath: [number, Pose][] = [
  [0, [8, 20, 54, 0.015, 0.24, 45]],
  [0.16, [0, 20, 46, -0.035, 0.27, 45]],
  [0.32, [-13, 20, 30, -0.19, 0.38, 45]],
  [0.405, [-18.4, 24, 21.5, -0.61, 0.15, 48]],
  [0.48, [-21, 31, 13, -1.18, 0.02, 58]],
  [0.55, [-22, 33, 8, -1.39, 0, 65]],
  [0.64, [-22.45, 28, 7.4, -1.43, 0, 68]],
  [0.74, [-21.7, 15, 7, -1.4, 0, 71]],
  [0.805, [-22, 6.4, 8, -0.92, 0, 62]],
  [0.86, [-22, 2.1, 9.4, -0.06, 0, 53]],
  [1, [-22, 2.15, 9.4, -0.015, 0, 45]],
]
export function cinemaRoll(t: number) {
  return 0.14 * Math.sin(Math.PI * smooth((t - 0.46) / 0.39))
}
function composeCity(out: number[], offset: number, mobile: number, take: number) {
  const t = clamp(offset / cinemaSpan)
  let segment = 0
  while (segment < cityPath.length - 2 && t > cityPath[segment + 1]![0]) segment++
  const [a, from] = cityPath[segment]!
  const [b, to] = cityPath[segment + 1]!
  const u = (t - a) / (b - a)
  const previous = cityPath[Math.max(0, segment - 1)]!
  const next = cityPath[Math.min(cityPath.length - 1, segment + 2)]!
  for (let i = 0; i < 6; i++) {
    const m0 = segment === 0 ? 0 : ((to[i]! - previous[1][i]!) / (b - previous[0])) * (b - a)
    const m1 =
      segment === cityPath.length - 2 ? 0 : ((next[1][i]! - from[i]!) / (next[0] - a)) * (b - a)
    out[i] =
      (2 * u ** 3 - 3 * u ** 2 + 1) * from[i]! +
      (u ** 3 - 2 * u ** 2 + u) * m0 +
      (-2 * u ** 3 + 3 * u ** 2) * to[i]! +
      (u ** 3 - u ** 2) * m1
    out[i] += take * shots[room.city]!.pickup[i]!
  }
  out[5] += mobile * Math.min(8, 74 - out[5])
}
// Position, Z, eye height and pitch for the reversible first-person reach.
const altarKeys = [
  [rimApproach, rimZ, 1.68, -0.09],
  [1.766, 17.13, 1.62, -0.3],
  [1.792, 16.99, 1.54, -0.61],
  [handRest, 16.95, 1.52, -0.69],
  [1.824, 16.83, 1.5, -0.74],
  [1.845, 16.22, 1.22, -1.18],
  [1.865, 15.69, 0.56, -1.05],
  [1.895, 15.31, 0.12, -0.25],
  [1.94, 15, 0.05, 0.62],
  [2, 12, 1.84, 0.125],
] as const
function slope(j: number, c: number) {
  if (j === 0 || j === altarKeys.length - 1) return 0
  const l = altarKeys[j - 1]!,
    m = altarKeys[j]!,
    r = altarKeys[j + 1]!
  const x = (m[c]! - l[c]!) / (m[0] - l[0]),
    y = (r[c]! - m[c]!) / (r[0] - m[0])
  return x * y <= 0 ? 0 : (2 * x * y) / (x + y)
}
function composePassage(out: number[], offset: number, mobile: number) {
  const position = offset + 1
  const settle = smooth((position - 0.78) / 0.13)
  const join = smooth((position - 1.94) / 0.06)
  out[5] = 45 + mobile * 8 + (6 + mobile * 3) * settle + (1 - mobile * 5) * join
  if (position <= rimApproach) {
    const t = passageProgress(position)
    const point = passagePoint(t)
    out[0] = point[0]
    out[1] = 2.15 - 0.47 * settle
    out[2] = point[1]
    const reveal = smooth((position - 1.658) / 0.044) * (1 - smooth((position - 1.71) / 0.035))
    out[3] = -0.015 - 0.075 * settle + 0.07 * reveal
    out[4] = passageHeading(t)
    return
  }
  let i = 0
  while (i < altarKeys.length - 2 && position > altarKeys[i + 1]![0]) i++
  const a = altarKeys[i]!,
    b = altarKeys[i + 1]!,
    span = b[0] - a[0],
    u = clamp((position - a[0]) / span)
  for (let c = 1; c <= 3; c++) {
    out[c === 1 ? 2 : c === 2 ? 1 : 3] =
      (2 * u ** 3 - 3 * u ** 2 + 1) * a[c]! +
      (u ** 3 - 2 * u ** 2 + u) * slope(i, c) * span +
      (-2 * u ** 3 + 3 * u ** 2) * b[c]! +
      (u ** 3 - u ** 2) * slope(i + 1, c) * span
  }
  out[0] = mobile * shots[room.entrance]!.phone[0]! * join
  out[3] += mobile * shots[room.entrance]!.phone[3]! * join
  out[4] = 0
}
const sphereExit: Pose = [4.58, 3.52, 2.08, -0.04, 0.03, 51]
export function compose(out: number[], scene: number, offset: number, mobile: number, elapsed: number) {
  const shot = shots[scene]
  const before = smooth(-offset / 0.52),
    after = smooth(offset / 0.52)
  const take = (1 - smooth(elapsed / shot.duration)) * (1 - smooth(Math.abs(offset) / 0.37))
  if (scene === room.city) {
    if (offset > cinemaSpan) {
      composePassage(out, offset - 1, mobile)
      out[0] -= 22
      out[2] -= 59.2
      return 0
    }
    composeCity(out, offset, mobile, take)
    return take
  }
  if (scene === room.labyrinth) {
    composePassage(out, offset, mobile)
    return 0
  }
  if (scene === room.entrance && offset < 0) {
    composePassage(out, offset + 1, mobile)
    if (offset > -0.14) {
      const exit = smooth((offset + 0.14) / 0.14)
      const lift = Math.sin(Math.PI * exit)
      const base = shots[room.entrance]!
      for (let i = 0; i < 6; i++) {
        const start = sphereExit[i]!
        out[i] = start + (base.base[i]! + mobile * base.phone[i]! - start) * exit
      }
      out[1] += lift * 0.45
    }
    return 0
  }
  for (let i = 0; i < 6; i++) {
    const panCorrection = i === 0 ? 0.61 : i === 2 && scene !== room.machine ? 0.35 : i === 4 ? 0.3 : 0
    out[i] =
      shot.base[i] +
      mobile * shot.phone[i] +
      (1 - mobile * panCorrection) *
        (before * shot.enter[i] +
          after * shot.leave[i] +
          (scene === room.entrance ? 0 : take) * shot.pickup[i])
  }
  return take
}

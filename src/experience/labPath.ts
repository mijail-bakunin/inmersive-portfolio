import { labyrinthPlan, cellSize } from './labyrinthLayout.ts'

type Point = readonly [number, number]

// A route through the same cells used to build the passage.
const queue: [number, number, Point[]][] = [[6, 0, []]]
const seen = new Set<string>()
let cells: Point[] = []
for (let i = 0; i < queue.length; i++) {
  const [x, row, path] = queue[i]!
  const key = x + ',' + row
  if (seen.has(key) || labyrinthPlan[row]?.[x] !== '.') continue
  seen.add(key)
  const next: Point[] = [...path, [x, row]]
  if (x === 6 && row === 12) { cells = next; break }
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]])
    queue.push([x + dx!, row + dy!, next])
}
const points: Point[] = [[0, 68.6], [0, 54.8],
  ...cells.map(([x, row]): Point => [(x - 6) * cellSize, 36 + (6 - row) * cellSize]),
  [0, 12]]
const corners = points.filter((p, i) => {
  if (i === 0 || i === points.length - 1) return true
  const a = points[i - 1]!, b = points[i + 1]!
  return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > .001
})
const samples: Point[] = [corners[0]!]
for (let i = 1; i < corners.length - 1; i++) {
  const a = corners[i - 1]!, p = corners[i]!, b = corners[i + 1]!
  const before = Math.hypot(a[0] - p[0], a[1] - p[1])
  const after = Math.hypot(b[0] - p[0], b[1] - p[1])
  const radius = Math.min(.85, before / 3, after / 3)
  const u: Point = [p[0] + (a[0] - p[0]) * radius / before, p[1] + (a[1] - p[1]) * radius / before]
  const v: Point = [p[0] + (b[0] - p[0]) * radius / after, p[1] + (b[1] - p[1]) * radius / after]
  samples.push(u)
  for (let j = 1; j <= 8; j++) {
    const t = j / 8, s = 1 - t
    samples.push([s*s*u[0] + 2*s*t*p[0] + t*t*v[0], s*s*u[1] + 2*s*t*p[1] + t*t*v[1]])
  }
}
samples.push(corners[corners.length - 1]!)
const lengths = [0]
for (let i = 1; i < samples.length; i++)
  lengths.push(lengths[i - 1]! + Math.hypot(samples[i]![0] - samples[i - 1]![0], samples[i]![1] - samples[i - 1]![1]))
const headings: number[] = []
for (let i = 0; i < samples.length; i++) {
  const a = samples[Math.max(0, i - 1)]!, b = samples[Math.min(samples.length - 1, i + 1)]!
  const angle = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))
  const previous = headings[i - 1] ?? angle
  headings.push(previous + Math.atan2(Math.sin(angle - previous), Math.cos(angle - previous)))
}
function segmentAt(t: number) {
  const d = Math.max(0, Math.min(1, t)) * lengths[lengths.length - 1]!
  let lo = 0, hi = lengths.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (lengths[mid]! < d) lo = mid
    else hi = mid
  }
  return [lo, hi, (d - lengths[lo]!) / (lengths[hi]! - lengths[lo]!)] as const
}
export function passagePoint(t: number): Point {
  const [lo, hi, f] = segmentAt(t)
  const a = samples[lo]!, b = samples[hi]!
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}
export function passageHeading(t: number) {
  const [lo, hi, f] = segmentAt(t)
  return headings[lo]! + (headings[hi]! - headings[lo]!) * f
}

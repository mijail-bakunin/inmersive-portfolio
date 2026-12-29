// The same plan drives construction and collision detection.
export const labyrinthPlan = [
  '######.######',
  '#....#.#....#',
  '#.##.#.#.##.#',
  '#....#.#....#',
  '###.#...###.#',
  '#...........#',
  '#.###...###.#',
  '#...#...#...#',
  '###.#.#.#.###',
  '#...#...#...#',
  '#.#####.###.#',
  '#...........#',
  '######.######',
] as const

export const cellSize = 2.6
export const altarZ = -24
export const startZ = 24.7
export const wallAt = (x: number, z: number) => {
  const col = Math.floor(x / cellSize + 6.5)
  const row = Math.floor(6.5 - z / cellSize)
  if (row < 0) return Math.abs(x) > 3.6 || z > 27.5
  if (row > 12) return Math.abs(x) > 19 || z < -29
  if (col < 0 || col > 12) return true
  return labyrinthPlan[row]?.[col] === '#'
}

// A swept circle, subdivided so even a delayed frame cannot tunnel through a wall.
export function canStand(x: number, z: number, radius = 0.28) {
  for (const dx of [-radius, 0, radius])
    for (const dz of [-radius, 0, radius])
      if (wallAt(x + dx, z + dz)) return false
  if (z > 17 && z < 19.6 && Math.abs(x) > 1.3 - radius) return false
  for (const cx of [-7.8, 7.8])
    for (const cz of [-19.2, -26.7])
      if (Math.abs(x - cx) < 1.05 + radius && Math.abs(z - cz) < 1.05 + radius) return false
  return Math.hypot(x, z - altarZ) > 2.04 + radius
}

export function moveInLab(x: number, z: number, dx: number, dz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15))
  for (let i = 0; i < steps; i++) {
    if (canStand(x + dx / steps, z)) x += dx / steps
    if (canStand(x, z + dz / steps)) z += dz / steps
  }
  return [x, z] as const
}

// Distances to the chamber provide a route even when only still images are available.
const distances = Array.from({ length: 13 }, () => Array<number>(13).fill(Infinity))
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const queue: [number, number][] = [[6, 12]]
distances[12]![6] = 0
for (let i = 0; i < queue.length; i++) {
  const [x, y] = queue[i]!
  for (const [dx, dy] of neighbors) {
    const nx = x + dx, ny = y + dy
    if (labyrinthPlan[ny]?.[nx] !== '.' || distances[ny]![nx] !== Infinity) continue
    distances[ny]![nx] = distances[y]![x]! + 1
    queue.push([nx, ny])
  }
}
export function labDirection(x: number, z: number, yaw: number): 'forward' | 'left' | 'right' {
  const col = Math.floor(x / cellSize + 6.5), row = Math.floor(6.5 - z / cellSize)
  let tx = 0, tz = row < 0 ? 0 : altarZ
  if (row >= 0 && row <= 12 && col >= 0 && col <= 12) {
    const cx = (col - 6) * cellSize, cz = (6 - row) * cellSize
    if (Math.hypot(x - cx, z - cz) > .65) { tx = cx; tz = cz }
    else {
      const next = neighbors.find(([dx, dy]) =>
        distances[row + dy]?.[col + dx] === distances[row]![col]! - 1)
      if (next) { tx = (col + next[0] - 6) * cellSize; tz = (6 - row - next[1]) * cellSize }
    }
  }
  const angle = Math.atan2(-(tx - x), -(tz - z)) - yaw
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
  return turn > Math.PI / 4 ? 'left' : turn < -Math.PI / 4 ? 'right' : 'forward'
}

import { cellSize, labyrinthPlan } from './labyrinthLayout.ts'
import {
  passageHeading,
  passagePoint,
  passageProgress,
  rimApproach,
  rimZ,
  routePosition,
  handRest,
} from './labPath.ts'

const radius = 0.24
const margin = cellSize / 2 + radius
const limit = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export function canStand(x: number, z: number) {
  const ax = Math.abs(x)
  if (z > 68.6 || z < 10.33) return false
  if (z > 52.9) {
    // The approach has two freestanding piers and wider side walls.
    if (
      ax > 3.6 - radius ||
      (Math.abs(z - 54.8) < 0.43 + radius && Math.abs(ax - 2.65) < 0.28 + radius)
    )
      return false
    if (z < 53.25 && ax > 1.3 - radius) return false
    return true
  }
  if (z < 19.1) {
    if (ax > 7.45 || Math.hypot(x, z - 15) < 1.81 + radius) return false
    if (Math.abs(ax - 5.35) < 1.06 && (Math.abs(z - 12.1) < 1.06 || Math.abs(z - 17.1) < 1.06))
      return false
    return z <= 19.1 - radius || ax <= 1.3 - radius
  }
  if (ax > 16.9 - radius) return false
  // The radius need only be checked against the nine neighbouring cells.
  const col = Math.round(6 + x / cellSize),
    row = Math.round(6 + (36 - z) / cellSize)
  for (let i = row - 1; i <= row + 1; i++)
    for (let j = col - 1; j <= col + 1; j++) {
      if (labyrinthPlan[i]?.[j] !== '#') continue
      if (Math.abs(x - (j - 6) * cellSize) < margin && Math.abs(z - 36 - (6 - i) * cellSize) < margin)
        return false
    }
  return true
}

export function createWalker(position: number) {
  const t = passageProgress(Math.min(position, rimApproach))
  const [x, z] = passagePoint(t)
  return {
    x,
    z,
    yaw: passageHeading(t),
    pitch: -0.09,
    bob: 0,
    weight: 1,
    p: position,
    travelled: 0,
    reach: position > rimApproach,
    pause: 0,
    stride: 0,
  }
}
export type Walker = ReturnType<typeof createWalker>

// Move in the camera's horizontal plane, even while looking up or down.
// Substeps and per-axis sliding keep diagonal input from catching on walls.
export function walk(w: Walker, forward: number, side: number) {
  const sin = Math.sin(w.yaw),
    cos = Math.cos(w.yaw)
  const count = Math.max(1, Math.ceil(Math.hypot(forward, side) / 0.065))
  const dx = (cos * side - sin * forward) / count,
    dz = (-cos * forward - sin * side) / count
  const x0 = w.x,
    z0 = w.z
  for (let i = 0; i < count; i++) {
    if (canStand(w.x + dx, w.z)) w.x += dx
    if (canStand(w.x, w.z + dz)) w.z += dz
  }
  const travelled = Math.hypot(w.x - x0, w.z - z0)
  w.travelled += travelled
  if (travelled > 0) w.p = routePosition(w.x, w.z)
  return travelled
}

export function look(w: Walker, yaw: number, pitch: number) {
  w.yaw = Math.atan2(Math.sin(w.yaw + yaw), Math.cos(w.yaw + yaw))
  w.pitch = limit(w.pitch + pitch, -1.24, 1.19)
}

export function advanceWalker(
  w: Walker,
  forward: number,
  side: number,
  dt: number,
  intentional: number,
) {
  if (!w.reach) {
    const distance = walk(w, forward * dt, side * dt)
    w.stride += (Math.min(1, distance / (dt * 2.1 + 0.0001)) - w.stride) * (1 - Math.exp(-dt * 14))
    w.bob = 0.013 * Math.sin(w.travelled * 8.7) * w.stride
    const r = Math.hypot(w.x, w.z - 15)
    const facing = (w.x * Math.sin(w.yaw) + (w.z - 15) * Math.cos(w.yaw)) / r
    if (intentional > 0 && r <= rimZ - 15 && facing > 0.6) {
      w.reach = true
      w.p = rimApproach
    }
    return
  }
  // Momentum alone must never take a visitor into the water.
  w.bob = 0
  if (intentional < 0) {
    w.pause = 0
    w.p = Math.max(rimApproach, w.p - dt * 0.089)
    if (w.p <= rimApproach) {
      w.reach = false
      w.p = routePosition(w.x, w.z)
    }
  } else if (w.p < handRest) {
    w.p = Math.min(handRest, w.p + dt * 0.057)
  } else if (intentional > 0) {
    if (w.p === handRest && w.pause < 0.75) w.pause += dt
    else w.p = Math.min(2, w.p + dt * 0.068)
  }
  const f = limit((w.p - rimApproach) / 0.046, 0, 1)
  w.weight = 1 - f * f * (3 - 2 * f)
}

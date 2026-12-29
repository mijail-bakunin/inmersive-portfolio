import { labyrinthPlan, cellSize } from './labyrinthLayout'
import { motion, set } from './state'

export const walk = {
  active: false, x: 0, z: 68.6, yaw: 0, pitch: -.05,
  falling: -1, started: 0, offered: false,
}
export function startWalk(reverse = false) {
  Object.assign(walk, {
    active: true, x: 0, z: reverse ? 18.2 : 67.5,
    yaw: reverse ? Math.PI : 0, pitch: -.05, falling: -1, started: 0, offered: false,
  })
  set({ walking: true })
}
export function stopWalk() {
  walk.active = false
  walk.falling = -1
  set({ walking: false })
}
// Test the player's radius against the same cells used by the walls.
export function canStand(x: number, z: number) {
  const r = .24
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4, px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r
    if (pz > 52.9) {
      if (Math.abs(px)>2.25 || pz>70) return false
    } else if (pz >= 19.1) {
      const col=Math.round(px/cellSize+6)
      const row=Math.round(6-(pz-36)/cellSize)
      if (labyrinthPlan[row]?.[col] !== '.') return false
    } else if (Math.abs(px)>3.45 || pz<16.8) return false
  }
  return true
}
export function moveWalk(forward: number, strafe: number) {
  const sin=Math.sin(walk.yaw), cos=Math.cos(walk.yaw)
  const dx=-sin*forward+cos*strafe, dz=-cos*forward-sin*strafe
  // Small substeps prevent crossing thin walls on a large wheel gesture.
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12))
  for(let i=0;i<count;i++) {
    if(canStand(walk.x+dx/count,walk.z)) walk.x+=dx/count
    if(canStand(walk.x,walk.z+dz/count)) walk.z+=dz/count
  }
}
export function beginFall(now: number) {
  if (walk.falling >= 0) return
  walk.falling=0
  walk.started=now
  motion.hold=false
}

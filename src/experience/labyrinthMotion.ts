import { altarZ, moveInLab, startZ } from './labyrinthLayout'
import type { Texture } from 'three'

// Camera and input are transient. React only receives changes to the nearby state.
export const labMotion = {
  x: 0, z: startZ, yaw: 0, pitch: 0,
  forward: 0, right: 0, turn: 0,
  keys: new Set<string>(),
  near: false, diving: false, dive: 0, completed: false,
  holding: false, hand: 0, aiming: false,
  rim: { x: 0, y: 0, visible: false },
  videoTexture: null as Texture | null,
  reset(atAltar = false) {
    this.x = 0
    this.z = atAltar ? altarZ + 2.6 : startZ
    this.yaw = 0
    this.pitch = atAltar ? -0.32 : 0.12
    this.forward = this.right = this.turn = 0
    this.keys.clear()
    this.near = atAltar
    this.diving = this.completed = false
    this.dive = 0
    this.holding = false
    this.hand = 0
    this.aiming = false
    this.rim.visible = false
  },
  step(dt: number, reduced: boolean) {
    const key = (s: string) => Number(this.keys.has(s))
    const f = this.forward + key('ArrowUp') + key('w') - key('ArrowDown') - key('s')
    const r = this.right + key('d') - key('a')
    const turn = this.turn + key('e') + key('ArrowRight') - key('q') - key('ArrowLeft')
    if (turn) this.aiming = false
    if (this.aiming) {
      const target = Math.atan2(this.x, this.z - altarZ)
      const difference = Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw))
      const blend = reduced ? 1 : 1 - Math.exp(-5 * dt)
      this.yaw += difference * blend
      this.pitch += (-.48 - this.pitch) * blend
      if (Math.abs(difference) + Math.abs(this.pitch + .48) < .005) this.aiming = false
    }
    if (!reduced && !this.diving) {
      this.yaw -= turn * dt * 1.25
      const scale = 2.75 * Math.min(dt, 0.05) / Math.max(1, Math.hypot(f, r))
      const dx = (-Math.sin(this.yaw) * f + Math.cos(this.yaw) * r) * scale
      const dz = (-Math.cos(this.yaw) * f - Math.sin(this.yaw) * r) * scale
      ;[this.x, this.z] = moveInLab(this.x, this.z, dx, dz)
    }
    const distance = Math.hypot(this.x, this.z - altarZ)
    const wasNear = this.near
    this.near = distance < 4.3
    if (this.near && !wasNear) this.aimAtAltar()
    if (!this.diving) {
      this.hand = Math.max(0, Math.min(1, this.hand + (this.holding && this.near ? dt / 2.8 : -dt * 1.8)))
      if (this.hand >= 1) { this.diving = true; this.keys.clear() }
    }
    if (this.diving) this.dive = Math.min(1, this.dive + (reduced ? 1 : dt / 3.1))
  },
  nudge(forward: number, right: number) {
    const dx = (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * right) * 1.3
    const dz = (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * right) * 1.3
    ;[this.x, this.z] = moveInLab(this.x, this.z, dx, dz)
    const wasNear = this.near
    this.near = Math.hypot(this.x, this.z - altarZ) < 4.3
    if (this.near && !wasNear) {
      this.yaw = Math.atan2(this.x, this.z - altarZ)
      this.pitch = -.48
    }
  },
  aimAtAltar() {
    this.aiming = true
  },
}

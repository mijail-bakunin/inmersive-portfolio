import * as T from 'three'
import { Kit, type V } from './kit'
const { PI, sin, cos } = Math

export function gear(k: Kit, center: V, radius: number, dir: number) {
  const g = k.group(center),
    steel = k.surface(2, 0.88)
  k.tube([0, 0, 0], radius, 0.26, steel, g, 48)
  k.tube([0, 0, 0], radius * 0.91, 0.29, k.surface(3, 0.71), g, 48)
  k.tube([0, 0, 0], radius * 0.44, 0.39, steel, g, 32)
  const ring = k.geometry('gear rim', () => new T.TorusGeometry(1, 0.013, 5, 64))
  k.mesh(ring, k.flat(), [0, -0.18, 0], [radius * 0.76, radius * 0.76, radius * 0.76], g).rotation.x =
    PI / 2
  const geo = k.geometry('tooth', () => new T.BoxGeometry(0.152, 0.245, 0.23))
  const teeth = new T.InstancedMesh(geo, steel, 44),
    mat = new T.Matrix4()
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * 2 * PI
    mat.makeRotationY(a)
    mat.setPosition(sin(a) * radius, 0, cos(a) * radius)
    teeth.setMatrixAt(i, mat)
  }
  g.add(teeth)
  return (phase: number) => (g.rotation.y = dir * phase)
}

export function robot(k: Kit, pos: V, side: number, size: number) {
  const steel = k.surface(2, 0.74),
    carbon = k.surface(0, 0.33),
    led = k.flat([0.7, 0.18, 0.055])
  const g = k.group(pos)
  g.scale.set(size * side, size, size)
  k.tube([0, 0.46, 0], 0.84, 0.91, carbon, g)
  k.tube([0, 0.91, 0], 0.89, 0.14, steel, g)
  k.tube([0, 1.03, 0], 0.69, 0.045, led, g)
  k.tube([0, 1.26, 0], 0.65, 0.38, steel, g)
  function joint(parent: T.Group, y: number, scale: number) {
    const j = k.group([0, y, 0], parent)
    const radii = [0.6, 0.48, 0.4, 0.29, 0.122]
    for (let i = 0; i < 5; i++)
      k.tube(
        [0, 0, 0],
        radii[i] * scale,
        (0.91 + i * 0.114) * scale,
        [steel, carbon, steel, carbon, led][i],
        j,
        24,
      ).rotation.x = PI / 2
    return j
  }
  function link(g: T.Group, h: number, w: number) {
    k.box([0, h * 0.5, 0], [w, h, w * 0.86], steel, g)
    k.box([0, h * 0.5, w * 0.427], [w * 0.71, h * 0.89, 0.05], carbon, g)
    for (const s of [-1, 1]) {
      k.tube([s * w * 0.62, h * 0.5, 0], w * 0.112, h * 0.87, steel, g, 12)
      k.tube([s * w * 0.62, h * 0.35, 0], w * 0.15, h * 0.52, carbon, g, 12)
    }
    k.box([-0.2 * w, h * 0.41, w * 0.47], [0.017, h * 0.42, 0.02], led, g)
    for (const side of [-1, 1])
      k.box([side * w * 0.29, h * 0.5, w * 0.47], [0.012, h * 0.74, 0.014], steel, g)
  }
  const base = joint(g, 1.55, 1)
  link(base, 3.07, 0.58)
  const elbow = joint(base, 3.07, 0.79)
  link(elbow, 2.59, 0.44)
  const wrist = joint(elbow, 2.59, 0.57)
  k.tube([0, 0.32, 0], 0.214, 0.65, steel, wrist)
  k.tube([0, 0.65, 0], 0.278, 0.052, led, wrist)
  for (const i of [-1, 1]) {
    k.box([0.223 * i, 0.85, 0], [0.088, 0.44, 0.12], steel, wrist).rotation.z = -0.31 * i
    k.box([0.214 * i, 1.15, 0], [0.068, 0.32, 0.12], steel, wrist).rotation.z = 0.41 * i
  }
  return (phase: number) => {
    const lift = cos(phase + (side > 0 ? 0 : PI)),
      reach = sin(phase)
    base.rotation.z = 0.32 + 0.23 * lift
    elbow.rotation.z = -1.44 - 0.174 * lift + 0.19 * reach
    wrist.rotation.z = -1.39 + 0.45 * lift
    g.rotation.y = 0.18 * reach
  }
}

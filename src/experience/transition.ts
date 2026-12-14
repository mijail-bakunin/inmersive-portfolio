export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function smooth(x: number) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
export const stops = [0, 1, 2, 3, 4]
export const gate = 0.285
export function transition(p: number, reduced = false) {
  const position = clamp(p / 4) * 4
  const index = Math.min(Math.floor(position), 3),
    t = position - index
  const blend = reduced ? Number(t >= 0.5) : smooth((t - gate) / (1 - 2 * gate))
  return { index, t, blend, active: Math.round(position), energy: 4 * blend * (1 - blend) }
}
// Keep short gestures in the current shot. Only finish a cut if two rooms are visible.
export function landing(p: number, direction: number) {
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
export function compose(out: number[], scene: number, offset: number, mobile: number, elapsed: number) {
  const shot = shots[scene]
  const before = smooth(-offset / 0.52),
    after = smooth(offset / 0.52)
  const take = (1 - smooth(elapsed / shot.duration)) * (1 - smooth(Math.abs(offset) / 0.37))
  for (let i = 0; i < 6; i++) {
    const panCorrection = i === 0 ? 0.61 : i === 2 && scene !== 3 ? 0.35 : i === 4 ? 0.3 : 0
    out[i] =
      shot.base[i] +
      mobile * shot.phone[i] +
      (1 - mobile * panCorrection) *
        (before * shot.enter[i] + after * shot.leave[i] + take * shot.pickup[i])
  }
  return take
}

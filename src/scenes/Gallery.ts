import * as T from 'three'
import { Kit, type V } from '@/geometry/kit'
import { get, motion } from '@/experience/state'
import { trace } from '@/geometry/trace'
import { clamp, smooth } from '@/experience/transition'
import { artFragment, panelVertex } from '@/shaders/projects'
import { mist } from './Entrance'
import { worksCount } from '@/config/site'

export function gallery(k: Kit) {
  k.ground()
  k.dust(344)
  const blocks: [V, V][] = []
  for (let i = -7; i <= 7; i++) {
    blocks.push([
      [i * 3.46, 6, -8.3 - ((i * i) % 4)],
      [2.87, 12, 3.4],
    ])
    k.box([i * 3.46 - 1.43, 4.92, -6.5 - ((i * i) % 4)], [0.014, 9.4, 0.024], k.flat([0.51, 0.5, 0.57]))
  }
  k.boxes(blocks, k.surface(0, 0.32))
  k.box([0, 7, -16], [54, 20, 1], k.surface(0, 0.084))
  mist(k, [0, 0.3, -4], 26, 1.27)
  let last = -1,
    prior = -1,
    change = 1
  const interactive = { value: 0 }
  const pointer = { value: new T.Vector2() }
  k.ticks.push((time, dt) => {
    const { reduced, still } = get()
    const current = motion.expanded
    if (current !== last) {
      prior = last
      change = prior < 0 || current < 0 ? 1 : 0
      last = current
    }
    change = reduced || still ? 1 : clamp(change + dt / 0.58)
    interactive.value = T.MathUtils.damp(
      interactive.value,
      Number(!reduced && !still && motion.artwork),
      7,
      dt,
    )
    pointer.value.x = T.MathUtils.damp(pointer.value.x, reduced ? 0 : motion.x, 5, dt)
    pointer.value.y = T.MathUtils.damp(pointer.value.y, reduced ? 0 : motion.y, 5, dt)
  })
  for (let i = 0; i < worksCount; i++) {
    const g = k.group([0, 3.63, 0]),
      sign = i - 1
    const hover = { value: 0 },
      fade = { value: 1 }
    const spread = { value: 0 },
      previous = { value: i },
      slide = { value: 1 }
    const mat = k.shader(
      artFragment,
      { project: { value: i }, hover, fade, spread, previous, slide, pointer, interactive },
      panelVertex,
    )
    mat.side = T.DoubleSide
    const panel = k.mesh(
      k.geometry('ribbon', () => new T.PlaneGeometry(1, 1, 36, 28)),
      mat,
      [0, 0, 0.09],
      [4.07, 3.62, 1],
      g,
    )
    panel.frustumCulled = false
    trace(k, [0, 0, 0], 'emulsion', g, hover)
    const frame = k.flat([0.6, 0.59, 0.58])
    const glass = new T.MeshBasicMaterial({
      color: new T.Color(0.47, 0.42, 0.52),
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
    k.plane([0, 0, -0.19], 4.47, 4.33, glass, g)
    for (const d of [-1, 1]) {
      k.box([d * 2.24, 0, -0.19], [0.018, 4.34, 0.03], frame, g)
      k.box([0, d * 2.16, -0.19], [4.49, 0.012, 0.03], frame, g)
      k.box([d * 1.86, 3.95, -0.2], [0.009, 3.6, 0.02], frame, g)
      k.box([d * 2.24, 2.14, -0.18], [0.075, 0.075, 0.057], k.flat(), g)
    }
    k.picks.push({ object: panel, id: i })
    k.glow([0, 0, -0.39], 11, 10, 0.45, i === 1 ? [1, 0.24, 0.036] : [0.44, 0.38, 0.84], g)
    k.ticks.push((t, dt, offset) => {
      const { hover: hot, reduced, still } = get()
      const selected = motion.expanded === i,
        locked = motion.expanded !== -1
      spread.value = selected ? motion.focus : 0
      previous.value = selected && prior >= 0 ? prior : i
      slide.value = selected ? smooth(change) : 1
      const target = Number(locked ? selected : hot === i)
      hover.value = reduced || still ? target : T.MathUtils.damp(hover.value, target, 8, dt)
      fade.value = selected ? 1 : 1 - motion.focus * 0.91
      const mobile = 1 - T.MathUtils.smoothstep(k.resolution.x / k.resolution.y, 0.62, 1.45)
      const fly = smooth((Math.abs(offset) - 0.028) / 0.43)
      const enter = smooth((k.take - 0.12 * i) / 0.74)
      const front = hover.value * (1 - spread.value)
      const distance = 4.97 - 1.4 * mobile
      // A row at rest rolls into a vertical arc as the camera passes the end panels.
      const curve = offset < 0 ? -fly : fly
      const feature = smooth((sign * curve - 0.35) / 0.65)
      const scale = (1 - mobile * 0.31) * (1 + 0.061 * front)
      g.scale.set(scale * (1 + 0.89 * feature), scale * (1 + 0.28 * feature), scale)
      g.position.x = sign * distance * (1 - 0.43 * fly) + curve * 1.95
      g.position.z =
        (sign === 0 ? 1.1 : -0.47) +
        front * 0.86 -
        Math.abs(sign) * enter * 1.86 +
        fly * (sign * curve * 1.83 - 0.89)
      g.position.y =
        3.57 +
        0.23 * sign +
        (reduced ? 0 : Math.sin(t * 0.51 + i) * 0.075) +
        mobile * 1.24 +
        (-fly * sign * 1.84 - curve * 0.65 + enter * (sign - 0.2) * 1.55) * (1 - 0.34 * mobile)
      g.rotation.y = -sign * 0.345 * (1 - front) + curve * 0.42 + pointer.value.x * 0.14 * front
      g.rotation.x = fly * sign * 0.46 + enter * 0.36 - pointer.value.y * 0.12 * front
      g.rotation.z = curve * 0.097
    })
  }
}

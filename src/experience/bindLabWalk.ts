import { advanceWalker, createWalker, look, type Walker } from './labWalker'
import { handRest, rimApproach } from './labPath'
import { get, motion } from './state'

type Contact = { id: number; x: number; y: number }
const controls: Record<string, string> = {
  arrowup: 'forward',
  arrowdown: 'back',
  arrowleft: 'left',
  arrowright: 'right',
  w: 'forward',
  s: 'back',
  a: 'left',
  d: 'right',
  q: 'panLeft',
  e: 'panRight',
  r: 'tiltUp',
  f: 'tiltDown',
}

// One input owner. The browser's rounded scroll position is only a bookmark,
// never the source of the next frame of movement.
export function bindLabWalk(seek: (position: number) => void, interrupt: () => void) {
  let walker: Walker | null = null,
    frame = 0,
    last = 0,
    bookmark = -1
  let stick: Contact | null = null,
    drag: Contact | null = null
  let forward = 0,
    side = 0,
    turn = 0,
    tilt = 0,
    stickX = 0,
    stickY = 0
  let yawDelta = 0,
    pitchDelta = 0,
    coastX = 0,
    coastY = 0
  const held = new Map<string, string>(),
    taps = new Set<string>(),
    consumed = new Set<string>()
  const available = () => {
    const s = get()
    return (
      s.status === 'ready' && !s.still && !s.brief && !s.menu && s.project === null && !s.cameraPrompt
    )
  }
  const inside = () => motion.scroll >= (walker ? 0.78 : 0.89) && motion.scroll < 1.99995
  const stop = () => {
    held.clear()
    taps.clear()
    stick = null
    drag = null
    forward = side = turn = tilt = stickX = stickY = coastX = coastY = yawDelta = pitchDelta = 0
    last = 0
  }
  const reset = () => {
    stop()
    walker = null
    motion.walkPose = null
    bookmark = -1
  }
  const press = (name: string) => {
    for (const action of held.values()) if (action === name) return 1
    return 0
  }
  const value = (name: string) => press(name) || Number(taps.has(name))
  const publish = (w: Walker) => {
    motion.walkPose = w
    seek(w.p)
    bookmark = motion.scroll
  }
  const start = () => {
    if (!walker || Math.abs(motion.scroll - bookmark) > 0.001) {
      reset()
      interrupt()
      walker = createWalker(motion.scroll)
      bookmark = motion.scroll
      last = performance.now()
    }
    return walker
  }
  const keydown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase(),
      name = controls[key]
    if (
      !name ||
      !available() ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      (e.target instanceof Element &&
        e.target.closest('input,select,textarea,[contenteditable=true],dialog'))
    )
      return
    // A repeated key from the previous scene must never start a new jump.
    if (e.repeat && consumed.has(key)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    const reverse =
      motion.scroll >= 1.99995 && motion.scroll <= 2.001 && (key === 'arrowup' || key === 's')
    if (!inside() && !reverse && !held.has(key)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat || held.has(key)) return
    consumed.add(key)
    const w = start()
    if (reverse) {
      w.p = 2
      w.reach = true
    }
    held.set(key, reverse ? 'back' : name)
    taps.add(reverse ? 'back' : name)
  }
  const keyup = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase()
    held.delete(key)
    consumed.delete(key)
  }
  const pointerDown = (e: PointerEvent) => {
    if (
      e.button !== 0 ||
      !inside() ||
      !available() ||
      !(e.target instanceof Element) ||
      !e.target.closest('.stage')
    )
      return
    const move = e.pointerType === 'touch' && e.clientX < innerWidth * 0.5
    if (move ? stick : drag) return
    start()
    const contact = { id: e.pointerId, x: e.clientX, y: e.clientY }
    if (move) stick = contact
    else drag = contact
    if (e.target.hasPointerCapture(e.pointerId) || e.isTrusted) e.target.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  const pointerMove = (e: PointerEvent) => {
    if (stick?.id === e.pointerId) {
      const dx = e.clientX - stick.x,
        dy = stick.y - e.clientY
      const distance = Math.hypot(dx, dy)
      const gain = Math.min(1, Math.max(0, distance - 5) / 58) / Math.max(1, distance)
      stickX = dx * gain
      stickY = dy * gain
    } else if (drag?.id === e.pointerId) {
      const gain = e.pointerType === 'mouse' ? 0.0045 : 0.006
      yawDelta -= (e.clientX - drag.x) * gain
      pitchDelta -= (e.clientY - drag.y) * gain
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }
  const pointerUp = (e: PointerEvent) => {
    if (stick?.id === e.pointerId) {
      if (e.type === 'pointerup' && !walker?.reach) {
        coastX = stickX
        coastY = stickY
      }
      stick = null
      stickX = stickY = 0
    }
    if (drag?.id === e.pointerId) drag = null
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (!walker) return
    if (Math.abs(motion.scroll - bookmark) > 0.001 || get().status !== 'ready') {
      reset()
      return
    }
    if (!available() || document.hidden) {
      stop()
      return
    }
    const w = walker
    const dt = last ? Math.max(0, Math.min(0.1, (now - last) / 1000)) : 0
    last = now
    const intent = press('forward') - press('back') + stickY
    const drive = value('forward') - value('back') + (stick ? stickY : coastY)
    const strafe = value('right') - value('left') + (stick ? stickX : coastX)
    const pan = value('panLeft') - value('panRight'),
      pitch = value('tiltUp') - value('tiltDown')
    if (
      !drive &&
      !strafe &&
      !pan &&
      !pitch &&
      !yawDelta &&
      !pitchDelta &&
      !forward &&
      !side &&
      !turn &&
      !tilt &&
      !(w.reach && w.p < handRest)
    )
      return
    const smooth = (actual: number, target: number, rate: number) => {
      const v = target + (actual - target) * Math.exp(-dt * rate)
      return Math.abs(v) < 0.001 ? 0 : v
    }
    const speed = 3.65 / Math.max(1, Math.hypot(drive, strafe))
    forward = smooth(forward, drive * speed, drive ? 14 : 22)
    side = smooth(side, strafe * speed, strafe ? 14 : 22)
    turn = smooth(turn, pan * 2.05, 18)
    tilt = smooth(tilt, pitch * 1.45, 18)
    const f = 1 - Math.exp(-dt * 37)
    if (!w.reach) look(w, turn * dt + yawDelta * f, tilt * dt + pitchDelta * f)
    yawDelta *= 1 - f
    pitchDelta *= 1 - f
    if (Math.abs(yawDelta) < 0.00005) yawDelta = 0
    if (Math.abs(pitchDelta) < 0.00005) pitchDelta = 0
    const tap = !!taps.size || !!coastX || !!coastY
    const activeIntent = intent || (tap ? Math.sign(drive) : 0)
    if (tap && !held.size && !stick && !w.reach) {
      forward = drive * speed * 0.72
      side = strafe * speed * 0.72
      turn = pan * 1.3
      tilt = pitch
    }
    taps.clear()
    coastX = coastY = 0
    const resting = w.reach && w.p === handRest
    advanceWalker(w, forward, side, tap ? Math.max(0.031, dt) : dt, activeIntent)
    if (get().reduced) {
      // Keep user-directed movement, skip head bob, the lean and the plunge.
      w.bob = 0
      if (w.reach) {
        if (resting && activeIntent < 0) {
          w.p = rimApproach
          w.reach = false
          w.weight = 1
        } else {
          w.p = resting && w.p > handRest ? 2 : handRest
          w.weight = 0
        }
      }
    }
    if (w.p <= 0.781 && !w.reach) {
      reset()
      seek(0.78)
      return
    }
    if (w.p >= 2) {
      reset()
      seek(2)
      return
    }
    publish(w)
  }
  const wheel = (e: WheelEvent) => {
    if (!walker || !available() || !inside() || !e.deltaY || e.ctrlKey) return
    if (!(e.target instanceof Element) || !e.target.closest('.stage')) return
    // Keep the current branch when switching from walking to a wheel.
    e.preventDefault()
    e.stopImmediatePropagation()
    const amount = Math.max(-1, Math.min(1, e.deltaY / (e.deltaMode === 1 ? 3 : 80)))
    coastY = amount
    if (walker.reach && walker.p >= handRest && amount > 0) walker.pause = 1
  }
  const cancel = () => {
    stop()
    consumed.clear()
    if (walker) walker.bob = 0
  }
  window.addEventListener('keydown', keydown, true)
  window.addEventListener('keyup', keyup, true)
  window.addEventListener('pointerdown', pointerDown)
  window.addEventListener('pointermove', pointerMove)
  window.addEventListener('pointerup', pointerUp)
  window.addEventListener('pointercancel', pointerUp)
  window.addEventListener('wheel', wheel, { capture: true, passive: false })
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
  frame = requestAnimationFrame(tick)
  return {
    reset,
    dispose: () => {
      reset()
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', keydown, true)
      window.removeEventListener('keyup', keyup, true)
      window.removeEventListener('pointerdown', pointerDown)
      window.removeEventListener('pointermove', pointerMove)
      window.removeEventListener('pointerup', pointerUp)
      window.removeEventListener('pointercancel', pointerUp)
      window.removeEventListener('wheel', wheel, true)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    },
  }
}

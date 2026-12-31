import { bindPreferences } from './preferences'
import { bindLabWalk } from './bindLabWalk'
import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { get, set, motion, holdPortrait, releasePortrait } from './state'
import {
  transition,
  smooth,
  landing,
  room,
  lastStop,
  positionFromProgress,
  progressFromPosition,
  cinemaSpan,
  cinemaSeconds,
} from './transition'

export function useJourney() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const query = new URLSearchParams(location.search)
    const unbind = bindPreferences(query.has('still'))
    if (query.has('still') && query.has('light')) set({ light: true })
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const small = matchMedia('(max-width: 760px)')
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    const quality =
      small.matches || navigator.hardwareConcurrency < 5 ? 0 : devicePixelRatio > 1 ? 2 : 1
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    set({
      status: gl && !query.has('static') ? 'loading' : 'static',
      quality,
      reduced: reduce.matches,
      debug: process.env.NODE_ENV === 'development' && query.has('debug'),
      still: query.has('still'),
    })
    const updateMotion = () => set({ reduced: reduce.matches })
    reduce.addEventListener('change', updateMotion)
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.107,
      smoothWheel: !reduce.matches,
      syncTouch: false,
      prevent: (node) => node.hasAttribute('data-scroll-inner'),
    })
    const advance = () => lenis.raf(performance.now())
    gsap.ticker.add(advance)
    lenis.on('scroll', ScrollTrigger.update)
    const ui = document.documentElement.style
    let playbackFrame = 0,
      playing = false,
      lastTick = 0,
      playhead = 0,
      endHold = 0
    const stopCinema = () => {
      cancelAnimationFrame(playbackFrame)
      playing = false
      lastTick = 0
      endHold = 0
      if (get().cinemaPlaying) set({ cinemaPlaying: false })
    }
    const zoomCinema = (amount: number) => {
      motion.cinemaZoom = Math.max(0.8, Math.min(1.35, motion.cinemaZoom * Math.exp(amount)))
    }
    const seekCinema = (fraction: number) => {
      stopCinema()
      playhead = Math.max(0, Math.min(1, fraction))
      lenis.scrollTo(progressFromPosition(playhead * cinemaSpan) * lenis.limit, {
        immediate: true,
        force: true,
      })
      ctrl.update()
      update(ctrl.progress)
    }
    const tickCinema = (now: number) => {
      if (!playing) return
      if (
        document.hidden ||
        get().scene !== room.city ||
        get().menu ||
        get().brief ||
        get().project !== null
      ) {
        stopCinema()
        return
      }
      if (lastTick) playhead = Math.min(1, playhead + (now - lastTick) / (cinemaSeconds * 1000))
      lastTick = now
      lenis.scrollTo(progressFromPosition(playhead * cinemaSpan) * lenis.limit, {
        immediate: true,
        force: true,
      })
      ctrl.update()
      if (playhead >= 1) {
        if (!endHold) endHold = now
        if (now - endHold >= 1200) {
          stopCinema()
          motion.go(1)
          return
        }
      }
      playbackFrame = requestAnimationFrame(tickCinema)
    }
    const playCinema = () => {
      if (playing) {
        stopCinema()
        return
      }
      if (get().reduced || get().still || get().status !== 'ready') return
      playhead = Math.min(1, motion.scroll / cinemaSpan)
      if (playhead >= 0.999) seekCinema(0)
      playing = true
      lastTick = 0
      set({ cinemaPlaying: true })
      playbackFrame = requestAnimationFrame(tickCinema)
    }
    motion.seekCinema = seekCinema
    motion.playCinema = playCinema
    motion.zoomCinema = zoomCinema
    let direction = 0,
      resizing = false
    const update = (v: number) => {
      if (resizing) return
      const p = positionFromProgress(v)
      if (get().cinemaPlaying && Math.abs(p - playhead * cinemaSpan) > 0.02) stopCinema()
      if (motion.scroll !== p) direction = Math.sign(p - motion.scroll)
      motion.scroll = p
      const walked = motion.walkPose?.travelled ?? 0
      const introFade = Math.max((p - 0.91) / 0.023, walked / 1.3)
      ui.setProperty(
        '--lab-intro',
        String(
          get().status === 'static' || (get().reduced && !motion.walkPose) ? 1 : 1 - smooth(introFade),
        ),
      )
      const cameraOffer = smooth((p - 1.68) / 0.04) * (1 - smooth((p - 1.82) / 0.025))
      ui.setProperty('--altar-camera', String(cameraOffer))
      ui.setProperty('--altar-camera-visible', cameraOffer > 0.1 ? 'visible' : 'hidden')
      ui.setProperty('--cinema-title', String(1 - smooth((p / cinemaSpan - 0.08) / 0.16)))
      if (p <= 1)
        window.dispatchEvent(new CustomEvent('strata-cinema', { detail: Math.min(1, p / cinemaSpan) }))
      if (p > 1) motion.cinemaZoom = 1
      const reduced = get().reduced,
        { active } = transition(p, reduced)
      if (active !== get().scene) {
        motion.pick = null
        releasePortrait()
        motion.sector = -1
        motion.over = false
        set({ scene: active, hover: null })
      }
      const distance = reduced || get().status === 'static' ? 0 : p - active
      const fade =
        active === room.city
          ? smooth((p - 0.65) / 0.24)
          : smooth(
              (Math.abs(distance) - (active === room.gallery ? 0.255 : 0.125)) /
                (active === room.gallery ? 0.156 : 0.244),
            )
      ui.setProperty('--opacity', String(1 - fade))
      ui.setProperty('--turn', String(distance * -32) + 'deg')
      ui.setProperty('--click', fade > 0.9 ? 'none' : 'auto')
      ui.setProperty('--travel', String(-distance * (active === room.gallery ? 11 : 46)) + 'vh')
      ui.setProperty('--progress', String(v))
    }
    const ctrl = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (s) => update(s.progress),
      onRefresh: (s) => update(s.progress),
    })
    update(ctrl.progress)
    const seekPosition = (position: number) => {
      // A rounded browser scroll pixel cannot reliably encode a scene stop.
      const progress = progressFromPosition(position)
      lenis.scrollTo(progress * lenis.limit, { immediate: true, force: true })
      ctrl.update()
      update(progress)
    }
    let programmatic = false
    let quickFrame = 0,
      destination: number | null = null
    const stopKeys = () => {
      cancelAnimationFrame(quickFrame)
      destination = null
      motion.travelTarget = -1
    }
    // Avoid a one-frame mismatch between the viewport and Lenis' debounced dimensions.
    const resize = () => {
      const limit = document.documentElement.scrollHeight - window.innerHeight
      if (Math.abs(lenis.limit - limit) < 1 && Math.abs(ctrl.end - limit) < 1) return
      const position = destination === room.labyrinth ? 0.91 : (destination ?? motion.scroll)
      stopKeys()
      resizing = true
      try {
        lenis.resize()
        lenis.scrollTo(progressFromPosition(position) * lenis.limit, { force: true, immediate: true })
        ctrl.refresh()
        ctrl.update()
      } finally {
        resizing = false
      }
      update(ctrl.progress)
    }
    window.addEventListener('resize', resize)
    let startedCinema = false
    motion.go = (i: number, fast = false) => {
      startedCinema = true
      walkInput.reset()
      releasePortrait()
      stopCinema()
      stopKeys()
      resize()
      programmatic = false
      manual = false
      window.clearTimeout(settle)
      const target = Math.max(0, Math.min(lastStop, i))
      const positionTarget = target === room.labyrinth ? 0.91 : target
      set({ menu: false, brief: false, project: null, cameraPrompt: false })
      motion.skipArrival = fast ? target : -1
      motion.travelTarget = -1
      motion.arrivalScene = -1
      // Wall time keeps keyboard travel responsive even when the GPU misses frames.
      if (fast && !get().reduced && !get().still && get().status !== 'static') {
        const begin = performance.now(),
          from = window.scrollY,
          to = progressFromPosition(positionTarget) * lenis.limit
        destination = target
        const step = (now: number) => {
          const s = Math.min(1, Math.max(0, (now - begin) / 480))
          if (get().menu || get().project !== null || get().brief) {
            stopKeys()
            return
          }
          if (s === 1) seekPosition(positionTarget)
          else lenis.scrollTo(from + (to - from) * smooth(s), { immediate: true, force: true })
          if (s < 1) quickFrame = requestAnimationFrame(step)
          else destination = null
        }
        quickFrame = requestAnimationFrame(step)
        return
      }
      const diff = Math.abs(target - motion.scroll)
      programmatic = true
      if (!get().reduced && !get().still && get().status !== 'static') motion.travelTarget = target
      if (get().reduced || get().still || get().status === 'static') {
        seekPosition(positionTarget)
        programmatic = false
        motion.travelTarget = -1
        return
      }
      const begin = performance.now(),
        from = motion.scroll
      destination = target
      let current = from
      const duration = Math.min(3.65, 1.23 + 0.61 * diff) * 1000
      const travel = (now: number) => {
        if (destination !== target) return
        if (get().menu || get().project !== null || get().brief || get().cameraPrompt) {
          stopKeys()
          programmatic = false
          return
        }
        const t = Math.min(1, Math.max(0, (now - begin) / duration))
        const desired = from + (positionTarget - from) * (0.5 - 0.5 * Math.cos(Math.PI * t))
        // Advance from our own playhead, independent of browser rounding,
        // inertia and delayed scroll events. Sample both narrow joins too.
        let next = current + Math.max(-0.21, Math.min(0.21, desired - current))
        for (const join of [0.84, 1.81, 1.9]) {
          if ((current < join && next > join) || (current > join && next < join)) {
            next = join
          }
        }
        const done = t === 1 && Math.abs(next - positionTarget) < 0.0002
        current = done ? positionTarget : next
        seekPosition(current)
        if (!done) quickFrame = requestAnimationFrame(travel)
        else {
          programmatic = false
          destination = null
          motion.travelTarget = -1
          motion.arrivalScene = target
          if (target === room.city) playCinema()
        }
      }
      quickFrame = requestAnimationFrame(travel)
    }
    const hashScene = /^#scene-(\d)$/.exec(location.hash)?.[1]
    const hasSceneTarget = query.has('scene') || hashScene !== undefined
    const requestedScene = Number(query.get('scene') ?? hashScene)
    if (
      hasSceneTarget &&
      Number.isInteger(requestedScene) &&
      requestedScene >= 0 &&
      requestedScene <= lastStop
    )
      requestAnimationFrame(() => motion.go(requestedScene, true))
    const off = subscribeOverlays(lenis, () => update(ctrl.progress))
    const auto = useStudio.subscribe((s, old) => {
      if (s.menu || s.brief || s.project !== null || s.reduced) stopCinema()
      if (!startedCinema && s.status === 'ready' && old.status !== 'ready') {
        startedCinema = true
        if (!hasSceneTarget && s.scene === room.city && !s.still && !s.reduced && !document.hidden)
          playCinema()
      }
    })
    // After real wheel/touch input, give the user time to reverse the gesture.
    // Only the visible join between two shots should settle automatically.
    let settle = 0,
      manual = false
    const interact = (event?: Event) => {
      if (
        event?.type === 'touchmove' &&
        (motion.walkPose || !(event.target instanceof Element) || !event.target.closest('.stage'))
      )
        return
      if (get().project !== null || get().menu || get().brief || get().cameraPrompt) return
      stopCinema()
      stopKeys()
      window.clearTimeout(settle)
      // Cancel any outstanding programmatic Lenis animation before taking
      // input, including an interrupted jump in the reverse direction.
      if (programmatic) {
        programmatic = false
        motion.travelTarget = -1
        lenis.scrollTo(window.scrollY, { immediate: true, force: true })
      }
      motion.skipArrival = -1
      manual = true
      window.clearTimeout(settle)
    }
    const rest = () => {
      if (!manual || get().reduced) return
      window.clearTimeout(settle)
      settle = window.setTimeout(() => {
        manual = false
        const current = get()
        if (current.project !== null || current.menu || current.brief) return
        const pos = motion.scroll,
          target = landing(pos, direction)
        if (pos !== target)
          lenis.scrollTo(progressFromPosition(target) * lenis.limit, {
            duration: 0.72,
            easing: (t) => 1 - Math.pow(1 - t, 3),
          })
      }, 440)
    }
    const wheelZoom = (e: WheelEvent) => {
      if (
        get().scene !== room.city ||
        get().status !== 'ready' ||
        get().reduced ||
        get().menu ||
        get().brief ||
        e.ctrlKey ||
        !e.shiftKey
      )
        return
      if (!(e.target instanceof Element) || !e.target.closest('.stage')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      zoomCinema(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0018)
    }
    let drag: { id: number; x: number; y: number; start: number; moved: boolean } | null = null
    const dragStart = (e: PointerEvent) => {
      if (
        motion.walkPose ||
        get().scene !== room.city ||
        get().status !== 'ready' ||
        get().reduced ||
        e.button !== 0 ||
        !(e.target instanceof Element) ||
        !e.target.closest('.stage')
      )
        return
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: motion.scroll / cinemaSpan,
        moved: false,
      }
    }
    const dragMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.abs(dx) < Math.max(5, Math.abs(e.clientY - drag.y))) return
      drag.moved = true
      seekCinema(drag.start + dx / Math.max(240, innerWidth * 0.8))
    }
    const dragEnd = () => {
      drag = null
    }
    window.addEventListener('wheel', wheelZoom, { passive: false, capture: true })
    window.addEventListener('pointerdown', dragStart)
    window.addEventListener('pointermove', dragMove)
    window.addEventListener('pointerup', dragEnd)
    window.addEventListener('pointercancel', dragEnd)
    window.addEventListener('wheel', interact, { passive: true })
    window.addEventListener('touchmove', interact, { passive: true })
    window.addEventListener('scroll', rest, { passive: true })
    const move = (e: PointerEvent) => {
      motion.inside = e.target instanceof Element && !!e.target.closest('.stage')
      motion.artwork =
        e.pointerType === 'mouse' &&
        e.target instanceof Element &&
        !!e.target.closest('dialog.details') &&
        !e.target.closest('button,.story')
      document.documentElement.dataset.cursor = e.pointerType === 'mouse' ? 'mouse' : 'native'
      // A touch on the portrait control should leave the current framing alone.
      const onHoldControl =
        e.pointerType === 'touch' && e.target instanceof Element && e.target.closest('.interact')
      if (!onHoldControl) {
        motion.x = (e.clientX / innerWidth) * 2 - 1
        motion.y = 1 - (e.clientY / innerHeight) * 2
      }
      if (e.type === 'pointerdown') {
        motion.faceClick =
          get().scene === room.human && motion.inside && !get().reduced && e.button === 0
      }
      ui.setProperty('--mx', e.clientX + 'px')
      ui.setProperty('--my', e.clientY + 'px')
    }
    const leave = () => {
      motion.inside = false
      motion.artwork = false
      document.documentElement.dataset.cursor = 'native'
    }
    document.addEventListener('pointerleave', leave)
    const up = (event: PointerEvent) => releasePortrait(event.pointerId)
    const cancelHold = () => releasePortrait()
    let cinemaKey: string | null = null
    let resumeCinema = false
    const walkInput = bindLabWalk(seekPosition, () => {
      stopCinema()
      stopKeys()
      window.clearTimeout(settle)
      manual = false
      programmatic = false
      motion.travelTarget = -1
      motion.skipArrival = -1
      lenis.scrollTo(window.scrollY, { immediate: true, force: true })
    })
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (get().cameraPrompt) return
      if (get().project !== null) return
      if (e.key === 'Escape') {
        set({ menu: false, brief: false, project: null })
        return
      }
      if (
        get().brief ||
        get().menu ||
        get().project !== null ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (
        get().scene === room.human &&
        (e.key === '+' || e.code === 'NumpadAdd') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault()
        holdPortrait(null, e.code || e.key)
        return
      }
      if (get().scene === room.city && get().status === 'ready' && !get().reduced) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          if (!cinemaKey) resumeCinema = playing
          cinemaKey = e.key
          seekCinema(
            motion.scroll / cinemaSpan + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.1 : 0.025),
          )
          return
        }
        if (e.key === '+' || e.key === '=' || e.key === '-') {
          e.preventDefault()
          zoomCinema(e.key === '-' ? -0.09 : 0.09)
          return
        }
        if (e.code === 'Space' && e.target === document.body) {
          e.preventDefault()
          playCinema()
          return
        }
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault()
        motion.go((destination ?? get().scene) + 1, true)
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault()
        motion.go((destination ?? get().scene) - 1, true)
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        motion.go(e.key === 'Home' ? 0 : lastStop, true)
      }
    }
    const keyUp = (e: KeyboardEvent) => {
      releasePortrait(undefined, e.code || e.key)
      if (e.key !== cinemaKey) return
      cinemaKey = null
      if (resumeCinema && get().scene === room.city && motion.scroll < cinemaSpan - 0.001) playCinema()
      resumeCinema = false
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', cancelHold)
    document.addEventListener('visibilitychange', cancelHold)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', keyUp)
    return () => {
      stopCinema()
      walkInput.dispose()
      auto()
      window.removeEventListener('wheel', wheelZoom, true)
      window.removeEventListener('pointerdown', dragStart)
      window.removeEventListener('pointermove', dragMove)
      window.removeEventListener('pointerup', dragEnd)
      window.removeEventListener('pointercancel', dragEnd)
      stopKeys()
      window.clearTimeout(settle)
      releasePortrait()
      motion.faceClick = false
      motion.facePulse = 0
      window.removeEventListener('resize', resize)
      window.removeEventListener('wheel', interact)
      window.removeEventListener('touchmove', interact)
      window.removeEventListener('scroll', rest)
      gsap.ticker.remove(advance)
      document.removeEventListener('pointerleave', leave)
      unbind()
      ctrl.kill()
      off()
      lenis.destroy()
      reduce.removeEventListener('change', updateMotion)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', cancelHold)
      document.removeEventListener('visibilitychange', cancelHold)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', keyUp)
    }
  }, [])
}
import { useStudio } from './state'
function subscribeOverlays(lenis: Lenis, refresh: () => void) {
  return useStudio.subscribe((s, old) => {
    if (
      s.brief !== old.brief ||
      s.menu !== old.menu ||
      s.project !== old.project ||
      s.cameraPrompt !== old.cameraPrompt
    ) {
      if (s.brief || s.menu || s.cameraPrompt || s.project !== null) lenis.stop()
      else lenis.start()
    }
    if (s.reduced !== old.reduced) {
      lenis.options.smoothWheel = !s.reduced
      refresh()
    }
  })
}

import { bindPreferences } from './preferences'
import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { get, set, motion } from './state'
import { transition, smooth, landing } from './transition'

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
    const advance = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(advance)
    lenis.on('scroll', ScrollTrigger.update)
    const ui = document.documentElement.style
    let direction = 0,
      resizing = false
    const update = (v: number) => {
      if (resizing) return
      const p = v * 4
      if (motion.scroll !== p) direction = Math.sign(p - motion.scroll)
      motion.scroll = p
      const reduced = get().reduced,
        { active } = transition(p, reduced)
      if (active !== get().scene) {
        motion.pick = null
        motion.hold = false
        motion.sector = -1
        motion.over = false
        set({ scene: active, hover: null })
      }
      const distance = reduced || get().status === 'static' ? 0 : p - active
      const fade = smooth(
        (Math.abs(distance) - (active === 2 ? 0.255 : 0.125)) / (active === 2 ? 0.156 : 0.244),
      )
      ui.setProperty('--opacity', String(1 - fade))
      ui.setProperty('--turn', String(distance * -32) + 'deg')
      ui.setProperty('--click', fade > 0.9 ? 'none' : 'auto')
      ui.setProperty('--travel', String(-distance * (active === 2 ? 11 : 46)) + 'vh')
      ui.setProperty('--progress', String(v))
    }
    const ctrl = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (s) => update(s.progress),
      onRefresh: (s) => update(s.progress),
    })
    update(ctrl.progress)
    let quickFrame = 0,
      destination: number | null = null
    const stopKeys = () => {
      cancelAnimationFrame(quickFrame)
      destination = null
    }
    // Avoid a one-frame mismatch between the viewport and Lenis' debounced dimensions.
    const resize = () => {
      const limit = document.documentElement.scrollHeight - window.innerHeight
      if (Math.abs(lenis.limit - limit) < 1 && Math.abs(ctrl.end - limit) < 1) return
      const position = destination ?? motion.scroll
      stopKeys()
      resizing = true
      try {
        lenis.resize()
        lenis.scrollTo((position * lenis.limit) / 4, { force: true, immediate: true })
        ctrl.refresh()
        ctrl.update()
      } finally {
        resizing = false
      }
      update(ctrl.progress)
    }
    window.addEventListener('resize', resize)
    motion.go = (i: number, fast = false) => {
      resize()
      stopKeys()
      manual = false
      window.clearTimeout(settle)
      const target = Math.max(0, Math.min(4, i))
      set({ menu: false, brief: false, project: null })
      motion.skipArrival = fast ? target : -1
      // Wall time keeps keyboard travel responsive even when the GPU misses frames.
      if (fast && !get().reduced && !get().still) {
        const begin = performance.now(),
          from = window.scrollY,
          to = (target * lenis.limit) / 4
        destination = target
        const step = (now: number) => {
          const s = Math.min(1, Math.max(0, (now - begin) / 480))
          if (get().menu || get().project !== null || get().brief) {
            stopKeys()
            return
          }
          lenis.scrollTo(from + (to - from) * smooth(s), { immediate: true, force: true })
          if (s < 1) quickFrame = requestAnimationFrame(step)
          else destination = null
        }
        quickFrame = requestAnimationFrame(step)
        return
      }
      const diff = Math.abs(target - motion.scroll)
      lenis.scrollTo((target * lenis.limit) / 4, {
        immediate: get().reduced || get().still,
        force: true,
        duration: Math.min(3.65, 1.23 + 0.61 * diff),
        easing: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
      })
    }
    const off = subscribeOverlays(lenis, () => update(ctrl.progress))
    // After real wheel/touch input, give the user time to reverse the gesture.
    // Only the visible join between two shots should settle automatically.
    let settle = 0,
      manual = false
    const interact = () => {
      if (get().project !== null || get().menu || get().brief) return
      stopKeys()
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
          lenis.scrollTo((target * lenis.limit) / 4, {
            duration: 0.72,
            easing: (t) => 1 - Math.pow(1 - t, 3),
          })
      }, 440)
    }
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
      motion.x = (e.clientX / innerWidth) * 2 - 1
      motion.y = 1 - (e.clientY / innerHeight) * 2
      if (e.type === 'pointerdown') {
        motion.faceClick =
          get().scene === 1 && motion.inside && !get().reduced && e.button === 0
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
    const up = () => {
      motion.hold = false
    }
    const key = (e: KeyboardEvent) => {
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
        motion.go(e.key === 'Home' ? 0 : 4, true)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', up)
    window.addEventListener('keydown', key)
    return () => {
      stopKeys()
      window.clearTimeout(settle)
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
      window.removeEventListener('blur', up)
      window.removeEventListener('keydown', key)
    }
  }, [])
}
import { useStudio } from './state'
function subscribeOverlays(lenis: Lenis, refresh: () => void) {
  return useStudio.subscribe((s, old) => {
    if (s.brief !== old.brief || s.menu !== old.menu || s.project !== old.project) {
      if (s.brief || s.menu || s.project !== null) lenis.stop()
      else lenis.start()
    }
    if (s.reduced !== old.reduced) {
      lenis.options.smoothWheel = !s.reduced
      refresh()
    }
  })
}

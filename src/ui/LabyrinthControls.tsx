'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { SRGBColorSpace, VideoTexture } from 'three'
import { get, motion, set, useStudio, useText } from '@/experience/state'
import { room } from '@/experience/transition'
import { labMotion } from '@/experience/labyrinthMotion'
import { labDirection } from '@/experience/labyrinthLayout'

// Exploration uses the scene itself as the touch surface. Camera access is requested
// only from the same explicit hand gesture described in the on-screen notice.
export default function LabyrinthControls() {
  const t = useText().lab
  const { exploring, labNear, reduced, status, menu, brief } = useStudio()
  const capture = useRef<{ stream: MediaStream; video: HTMLVideoElement; texture: VideoTexture } | null>(null)
  const request = useRef(0)
  const [error, setError] = useState(false)
  const [preview, setPreview] = useState<MediaStream | null>(null)
  const [direction, setDirection] = useState<'forward' | 'left' | 'right'>('forward')
  const previewRef = useRef<HTMLVideoElement>(null)

  const stopCamera = useCallback(() => {
    request.current++
    const c = capture.current
    if (c) {
      c.stream.getTracks().forEach(track => track.stop())
      c.video.srcObject = null
      c.texture.dispose()
      capture.current = null
    }
    labMotion.videoTexture = null
    setPreview(null)
  }, [])
  const beginHand = useCallback(async () => {
    if (!labMotion.near || labMotion.diving || labMotion.holding) return
    labMotion.holding = true
    labMotion.aimAtAltar()
    const status = get().status
    if (capture.current) return
    setError(false)
    const id = ++request.current
    let stream: MediaStream | null = null
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable')
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false,
      })
      if (id !== request.current || !get().exploring) { stream.getTracks().forEach(t => t.stop()); return }
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      video.srcObject = stream
      await video.play()
      if (id !== request.current || !get().exploring) {
        stream.getTracks().forEach(t => t.stop()); video.srcObject = null; return
      }
      const texture = new VideoTexture(video)
      texture.colorSpace = SRGBColorSpace
      capture.current = { stream, video, texture }
      labMotion.videoTexture = texture
      if (status === 'static') setPreview(stream)
    } catch {
      stream?.getTracks().forEach(t => t.stop())
      if (id === request.current) setError(true)
    }
  }, [])
  useEffect(() => {
    if (status === 'static' && capture.current) setPreview(capture.current.stream)
  }, [status])
  useEffect(() => {
    const video = previewRef.current
    if (video) video.srcObject = preview
    return () => { if (video) video.srcObject = null }
  }, [preview])
  useEffect(() => {
    if (!exploring) return
    const visibility = () => {
      if (document.hidden) { stopCamera(); labMotion.holding = false; labMotion.keys.clear() }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      stopCamera()
      labMotion.holding = false
      labMotion.keys.clear()
    }
  // Capture lifetime follows exploration.
  }, [exploring, stopCamera])
  useEffect(() => {
    if (!labNear || menu || brief) {
      stopCamera()
      labMotion.holding = false
      labMotion.keys.clear()
      setError(false)
    }
  }, [labNear, menu, brief, stopCamera])

  useEffect(() => {
    if (!exploring) return
    let drag: { id: number; x: number; y: number; hand: boolean; touch: boolean } | null = null
    let frame = 0, last = 0
    const updateDirection = () => {
      if (status === 'static') setDirection(labDirection(labMotion.x, labMotion.z, labMotion.yaw))
    }
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'q', 'e']
    const down = (e: KeyboardEvent) => {
      if (get().menu || get().brief || get().project !== null) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') { e.preventDefault(); motion.go(room.city, true); return }
      if (e.code === 'Space' && labMotion.near) {
        e.preventDefault()
        if (!e.repeat) void beginHand()
        return
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (!keys.includes(key)) return
      e.preventDefault()
      if (reduced || status === 'static') {
        if (key === 'q' || key === 'e' || key === 'ArrowLeft' || key === 'ArrowRight') {
          labMotion.aiming = false
          labMotion.yaw += (key === 'q' || key === 'ArrowLeft' ? 1 : -1) * Math.PI / 4
        } else labMotion.nudge(Number(key === 'ArrowUp' || key === 'w') - Number(key === 'ArrowDown' || key === 's'),
          Number(key === 'd') - Number(key === 'a'))
        // Publish proximity after each discrete step.
        if (get().labNear !== labMotion.near) set({ labNear: labMotion.near })
        updateDirection()
      } else labMotion.keys.add(key)
    }
    const up = (e: KeyboardEvent) => {
      labMotion.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)
      if (e.code === 'Space') labMotion.holding = false
    }
    const start = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('.stage') || get().menu) return
      const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2
      const rim = labMotion.rim
      const hand = labMotion.near && (status === 'static' ||
        (rim.visible && Math.hypot(x - rim.x, y - rim.y) < .24))
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, hand, touch: e.pointerType === 'touch' }
      if (hand) void beginHand()
    }
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId || get().menu) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (drag.hand && Math.hypot(dx, dy) < 16) return
      if (drag.hand) { labMotion.holding = false; drag.hand = false }
      if (drag.touch) {
        labMotion.aiming = false
        labMotion.yaw -= dx * .005
        labMotion.nudge(Math.max(-1, Math.min(1, -dy * .025)), 0)
        if (get().labNear !== labMotion.near) set({ labNear: labMotion.near })
        updateDirection()
      } else if (!reduced && status !== 'static') {
        labMotion.aiming = false
        labMotion.yaw -= dx * .003
        labMotion.pitch = Math.max(-1.1, Math.min(1.1, labMotion.pitch - dy * .003))
      }
      drag.x = e.clientX; drag.y = e.clientY
    }
    const end = () => { drag = null; labMotion.holding = false }
    const wheel = (e: WheelEvent) => {
      if (get().menu || !(e.target instanceof Element) || !e.target.closest('.stage')) return
      e.preventDefault()
      labMotion.nudge(Math.max(-1, Math.min(1, -e.deltaY / 100)), 0)
      if (get().labNear !== labMotion.near) set({ labNear: labMotion.near })
      updateDirection()
    }
    // The static fallback has no renderer to advance the hand or the transition.
    const staticTick = (now: number) => {
      if (last && status === 'static') {
        labMotion.step(Math.min(.1, (now - last) / 1000), true)
        if (labMotion.diving) { motion.go(room.entrance, true); return }
      }
      last = now
      frame = requestAnimationFrame(staticTick)
    }
    if (status === 'static') frame = requestAnimationFrame(staticTick)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    window.addEventListener('pointerdown', start); window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end)
    window.addEventListener('blur', end); window.addEventListener('wheel', wheel, { passive: false, capture: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      window.removeEventListener('pointerdown', start); window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end); window.removeEventListener('wheel', wheel, true)
      // A renderer may finish loading during a held gesture. The exploration
      // lifetime effect releases the gesture when the scene actually closes.
      drag = null
      labMotion.keys.clear()
    }
  // Input handlers follow the active scene and motion preference.
  }, [exploring, reduced, status, beginHand])
  if (!exploring || menu || brief) return null
  return <>{preview && status === 'static' && labNear &&
    <video ref={previewRef} className="lab-static-reflection" autoPlay muted playsInline aria-hidden />}
  <div className="lab-caption" aria-live="polite">
    {labNear ? <><span>{t.handHint}</span>{error && <span>{t.cameraError}</span>}</> :
      status === 'static' ? <span>{t.directions[direction]}</span> :
        <><span className="lab-desktop-hint">{t.help}</span><span className="lab-touch-hint">{t.touchHelp}</span></>}
  </div>
  <button type="button" className="lab-skip" aria-label={t.skip} title={t.skip}
    onClick={() => motion.go(room.entrance, true)}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>
      <path d="M3 5v14l9-7L3 5Zm9 0v14l9-7-9-7Z" />
    </svg>
  </button></>
}

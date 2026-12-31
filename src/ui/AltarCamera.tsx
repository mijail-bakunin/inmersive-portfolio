'use client'
import { useEffect, useRef, useState } from 'react'
import { set, useStudio, useText } from '@/experience/state'
import { createFaceFeed } from '@/experience/altarPortrait'
import { room } from '@/experience/transition'

export default function AltarCamera() {
  const { cameraPrompt: open, scene } = useStudio()
  const t = useText()
  const dialog = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null),
    feed = useRef<(() => void) | null>(null)
  const generation = useRef(0)
  const [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false)
  const stop = () => {
    generation.current++
    feed.current?.()
    feed.current = null
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    if (video.current) video.current.srcObject = null
  }
  const close = () => {
    set({ cameraPrompt: false })
    setBusy(false)
    setError(false)
  }
  useEffect(() => {
    const d = dialog.current
    if (open && d && !d.open) d.showModal()
    if (!open && d?.open) d.close()
  }, [open])
  useEffect(() => {
    if (scene !== room.labyrinth) {
      stop()
      setEnabled(false)
      if (open) close()
    }
    // Stop the camera as soon as the visitor leaves the passage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene])
  useEffect(() => () => stop(), [])
  const enable = async () => {
    setBusy(true)
    setError(false)
    const id = ++generation.current
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable')
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      if (id !== generation.current || !video.current) {
        media.getTracks().forEach((track) => track.stop())
        return
      }
      stream.current = media
      video.current.srcObject = media
      await video.current.play()
      if (id !== generation.current) return
      feed.current = createFaceFeed(video.current)
      setEnabled(true)
      close()
    } catch {
      if (id === generation.current) {
        stop()
        setError(true)
        setBusy(false)
      }
    }
  }
  const cancel = () => {
    if (busy) stop()
    close()
  }
  return (
    <>
      {scene === room.labyrinth && (
        <button
          type="button"
          className="altar-camera-trigger"
          aria-label={t.mirrorTitle}
          onClick={() => {
            if (enabled) {
              stop()
              setEnabled(false)
            } else set({ cameraPrompt: true })
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden
          >
            <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </button>
      )}
      <dialog
        ref={dialog}
        className="altar-camera"
        aria-label={t.mirrorTitle}
        onCancel={(e) => {
          e.preventDefault()
          cancel()
        }}
      >
        <h2>{t.mirrorQuestion}</h2>
        <p>{t.mirrorPrivacy}</p>
        {error && <p role="status">{t.mirrorError}</p>}
        <div className="altar-actions">
          <button onClick={() => void enable()} disabled={busy}>
            {t.mirrorEnable}
          </button>
          <button onClick={cancel}>{t.mirrorSkip}</button>
        </div>
      </dialog>
      <video ref={video} playsInline muted hidden />
    </>
  )
}

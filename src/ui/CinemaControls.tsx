'use client'
import { useEffect, useRef } from 'react'
import { motion, useStudio, useText } from '@/experience/state'
import { cinemaSeconds } from '@/experience/transition'

function clock(t: number) {
  const seconds = Math.round(t * cinemaSeconds)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
export default function CinemaControls({ ready }: { ready: boolean }) {
  const t = useText()
  const playing = useStudio((s) => s.cinemaPlaying)
  const reduced = useStudio((s) => s.reduced || s.still)
  const range = useRef<HTMLInputElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const update = (e: Event) => {
      const p = (e as CustomEvent<number>).detail
      if (range.current) {
        range.current.value = String(Math.round(p * 1000))
        range.current.setAttribute('aria-valuetext', clock(p) + ' / ' + clock(1))
      }
      if (time.current) time.current.textContent = clock(p) + ' / ' + clock(1)
    }
    window.addEventListener('strata-cinema', update)
    update(new CustomEvent('strata-cinema', { detail: Math.min(1, motion.scroll / 0.78) }))
    return () => window.removeEventListener('strata-cinema', update)
  }, [])
  return (
    <section className="cinema-controls" aria-label={t.cinema}>
      {!reduced && <>
        <button type="button" disabled={!ready} onClick={motion.playCinema} aria-label={playing ? t.pause : t.play}>
          <span aria-hidden>{playing ? 'Ⅱ' : '▶'}</span>
        </button>
        <span className="cinema-time" ref={time}>{clock(0)} / {clock(1)}</span>
        <input ref={range} aria-label={t.seek} type="range" min="0" max="1000" defaultValue="0" disabled={!ready}
          onChange={(e) => motion.seekCinema(Number(e.target.value) / 1000)} />
        <button type="button" onClick={() => motion.zoomCinema(-0.09)} aria-label={t.zoomOut}>−</button>
        <button type="button" onClick={() => motion.zoomCinema(0.09)} aria-label={t.zoomIn}>+</button>
      </>}
      <button className="cinema-next" type="button" onClick={() => motion.go(1, true)} aria-label={t.nextScene}>
        <span aria-hidden>→</span>
      </button>
    </section>
  )
}

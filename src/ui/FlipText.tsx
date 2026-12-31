'use client'

import { useEffect, useRef } from 'react'

const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?+-'

export default function FlipText({ text }: { text: string }) {
  const board = useRef<HTMLSpanElement>(null)
  const characters = Array.from(text)
  const stopFrame = 8 + Math.max(0, characters.length - 1) * 2

  useEffect(() => {
    const element = board.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const letters = Array.from(text)
    const cells = Array.from(element.querySelectorAll<HTMLElement>('.flip-board__char'))
    let timer: number | undefined
    let started = false
    const animate = () => {
      if (started) return
      started = true
      let step = 0
      timer = window.setInterval(() => {
        step += 1
        const complete = step >= stopFrame
        cells.forEach((cell) => {
          const index = Number(cell.dataset.index)
          const character = letters[index]
          const locked = complete || step >= 8 + index * 2 || character === ' '
          const glyph = cell.querySelector<HTMLElement>('.flip-board__glyph')
          cell.dataset.locked = String(locked)
          cell.dataset.flip = step % 2 === 0 ? 'even' : 'odd'
          if (glyph) {
            const shown = locked ? character : glyphs[(step * 7 + index * 11) % glyphs.length]
            glyph.textContent = shown === ' ' ? '\u00a0' : shown
          }
        })
        if (complete) {
          if (timer !== undefined) window.clearInterval(timer)
          return
        }
      }, 48)
    }

    if (!('IntersectionObserver' in window)) {
      animate()
      return () => {
        if (timer !== undefined) window.clearInterval(timer)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          animate()
          observer.disconnect()
        }
      },
      { threshold: 0.25, rootMargin: '0px 0px -5% 0px' },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      if (timer !== undefined) window.clearInterval(timer)
    }
  }, [stopFrame, text])

  return (
    <span className="flip-text">
      <span className="visually-hidden">{text}</span>
      <span className="flip-board" ref={board} aria-hidden="true">
        {characters.map((character, index) => {
          if (character === ' ')
            return (
              <span className="flip-board__space" key={index}>
                {' '}
              </span>
            )
          return (
            <span
              className="flip-board__char"
              data-flip="even"
              data-locked="true"
              data-index={index}
              key={index}
            >
              <span className="flip-board__target" aria-hidden="true">
                {character}
              </span>
              <span className="flip-board__glyph">{character}</span>
            </span>
          )
        })}
      </span>
    </span>
  )
}

import { useEffect, useRef } from 'react'
import { number, site } from '@/config/site'
import { motion, set, useStudio, useText } from '@/experience/state'
import { Arrow } from './Interface'

export default function Projects() {
  const t = useText(),
    { projects } = t
  const { project, hover, status } = useStudio()
  const dialog = useRef<HTMLDialogElement>(null)
  const origin = useRef<HTMLButtonElement | null>(null)
  const list = useRef<HTMLElement>(null)
  const swipe = useRef<number[] | null>(null)
  useEffect(
    () => () => {
      motion.label = null
    },
    [],
  )
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (project !== null) {
      if (!el.open) {
        origin.current = list.current?.querySelectorAll('button')[project] ?? null
        motion.label = null
        el.showModal()
      }
      el.scrollTop = 0
    } else if (el.open) {
      el.close()
      origin.current?.focus({ preventScroll: true })
    }
  }, [project])
  function step(dir: number) {
    set({ project: ((project ?? 0) + dir + projects.length) % projects.length })
  }
  const item = projects[project ?? 0]
  const close = () => set({ project: null, hover: null })
  return (
    <>
      <section ref={list} className="projects" aria-label={t.concepts}>
        {projects.map((v, i) => (
          <button
            key={v.name}
            className={hover === i ? 'hot' : ''}
            aria-haspopup="dialog"
            onFocus={() => {
              motion.label = i
            }}
            onBlur={() => {
              motion.label = null
            }}
            onPointerEnter={() => {
              motion.label = i
            }}
            onPointerLeave={() => {
              motion.label = null
            }}
            onClick={() => set({ project: i })}
          >
            <small className="micro">
              {number(i)} / {t.concept}
            </small>
            <span>{v.name}</span>
            <Arrow angle={-45} />
          </button>
        ))}
      </section>
      <dialog
        ref={dialog}
        className="details"
        data-scroll-inner
        aria-label={t.details}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            step(e.key === 'ArrowLeft' ? -1 : 1)
          }
        }}
        onTouchStart={(e) => {
          const p = e.touches[0]
          swipe.current = [p.clientX, p.clientY]
        }}
        onTouchEnd={(e) => {
          if (!swipe.current) return
          const p = e.changedTouches[0],
            dx = p.clientX - swipe.current[0],
            dy = p.clientY - swipe.current[1]
          swipe.current = null
          if (Math.abs(dx) > Math.max(56, Math.abs(dy) * 1.7)) step(dx < 0 ? 1 : -1)
        }}
      >
        {status === 'static' && <div className={'poster art' + (project ?? 0)} aria-hidden />}
        <div className="edition micro">
          {site.name}™ <i /> {t.scenes[2].name}
        </div>
        <button className="close micro" onClick={close}>
          {t.gallery} <span>×</span>
        </button>
        <div className="story" aria-live="polite" aria-atomic>
          <div key={item.name}>
            <small className="micro">
              {t.concept} {number(project ?? 0)} &nbsp;/&nbsp; {item.year}
            </small>
            <h2>{item.name}</h2>
            <p className="micro">{item.type}</p>
            <p>{item.text}</p>
            <p className="micro tech">{item.tech}</p>
          </div>
        </div>
        <div className="pair">
          <button aria-label={t.previous} className="circle" onClick={() => step(-1)}>
            <Arrow angle={180} />
          </button>
          <span className="micro">
            {number(project ?? 0)} / {number(projects.length - 1)}
          </span>
          <button aria-label={t.next} className="circle" onClick={() => step(1)}>
            <Arrow />
          </button>
        </div>
      </dialog>
    </>
  )
}

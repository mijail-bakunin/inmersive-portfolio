import { room } from '@/experience/transition'
import CinemaControls from './CinemaControls'
import Preferences from './Preferences'
import Sound from './Sound'
import Contact from './Contact'
import Projects from './Projects'
import { useEffect, useRef } from 'react'
import { motion, set, useStudio, useText } from '@/experience/state'
import { number, site } from '@/config/site'

export function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg
      style={{ transform: 'rotate(' + angle + 'deg)' }}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden
    >
      <path d="M3 12H21M14 5L21 12L14 19" />
    </svg>
  )
}
function SceneMenu() {
  const t = useText()
  const { menu, scene } = useStudio()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (menu && !dialog.open) dialog.showModal()
    else if (!menu && dialog.open) dialog.close()
  }, [menu])
  return (
    <dialog ref={ref} className="scene-menu" aria-label={t.sceneMenu} onCancel={() => set({ menu: false })}>
      <button type="button" className="close micro" aria-label={t.close} onClick={() => set({ menu: false })}>
        <span aria-hidden>×</span>
      </button>
      <nav aria-label={t.jump}>
        {t.scenes.map(({ name }, i) => (
          <button
            type="button"
            key={name}
            aria-current={scene === i ? 'step' : undefined}
            onClick={() => motion.go(i)}
          >
            <small className="micro">{number(i)}</small>
            {name}
            <Arrow angle={-45} />
          </button>
        ))}
      </nav>
    </dialog>
  )
}
export default function Interface() {
  const t = useText(),
    { scenes, areas } = t
  const { scene, status, menu } = useStudio()
  const current = scenes[scene]
  return (
    <div className="ui">
      <title>{site.name + '™ — ' + t.title}</title>
      <meta name="description" content={t.description} />
      <div className="shade" />
      <header>
        <button
          aria-label={site.name + '™ — ' + t.start}
          className="brand"
          onClick={() => motion.go(0, true)}
        >
          <svg width="41" height="32" viewBox="0 0 44 34" fill="currentColor" aria-hidden>
            <path d="M14 1H43L38 9H9ZM9 13H38L33 21H4ZM4 25H33L28 33H0Z" />
          </svg>
          {site.name}
          <sup>™</sup>
        </button>
        <div className="tools">
          <Preferences />
          <Sound />
          <button
            type="button"
            className="menu"
            aria-label={t.sceneMenu}
            aria-haspopup="dialog"
            aria-expanded={menu}
            onClick={() => set({ menu: true })}
          >
            <span aria-hidden />
          </button>
        </div>
      </header>
      <article key={scene} className={'copy s' + scene}>
        <h1>
          {current.lines.map((l, i) => (
            <span key={l}>
              {l}
              {i === current.lines.length - 1 && scene !== room.exit && <em>.</em>}
            </span>
          ))}
        </h1>
        {scene === room.machine && (
          <ol className="sectors micro">
            {areas.map((name, i) => (
              <li
                key={name}
                onPointerEnter={() => (motion.sector = i)}
                onPointerLeave={() => (motion.sector = -1)}
              >
                <b>{number(i)}</b>
                {name}
              </li>
            ))}
          </ol>
        )}
        {scene === room.human && status === 'ready' && (
          <button
            type="button"
            className="interact"
            aria-label={t.disperse}
            onPointerDown={() => (motion.hold = true)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') motion.hold = true
            }}
            onKeyUp={() => (motion.hold = false)}
            onBlur={() => (motion.hold = false)}
          >
            <span className="circle" aria-hidden>+</span>
          </button>
        )}
        {scene === room.exit && <Contact />}
      </article>
      {scene === room.city && status === 'ready' && <CinemaControls />}
      {scene === room.gallery && <Projects />}
      <nav className="rail" aria-label={t.nav}>
        {scenes.map(({ name }, i) => (
          <button
            key={name}
            aria-label={number(i) + ' ' + name}
            aria-current={i === scene ? 'step' : undefined}
            className="micro"
            onClick={() => motion.go(i)}
          >
            <span>{number(i)}</span>
            <i />
          </button>
        ))}
      </nav>
      <div className="progress" />
      <div className="pointer" />
      <SceneMenu />
      {status === 'loading' && (
        <div className="loading micro" role="status">
          {site.name}™<i />
          {t.loading}
        </div>
      )}
    </div>
  )
}

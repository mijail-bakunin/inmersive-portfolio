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
function Menu() {
  const t = useText(),
    { scenes } = t
  const { menu, scene, manual, quality, reduced } = useStudio()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (menu) ref.current?.showModal()
    else ref.current?.close()
  }, [menu])
  return (
    <dialog ref={ref} aria-label={t.sceneMenu} onCancel={() => set({ menu: false })}>
      <button className="close micro" onClick={() => set({ menu: false })}>
        {t.close} <span>×</span>
      </button>
      <nav aria-label={t.jump}>
        {scenes.map(({ name }, i) => (
          <button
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

      {process.env.NEXT_PUBLIC_SOURCE_ZIP === 'enabled' && (
        <a className="source micro" download href="/immersive-portfolio.zip">
          {t.download} <Arrow angle={90} />
        </a>
      )}
    </dialog>
  )
}
export default function Interface() {
  const t = useText(),
    { scenes, areas } = t
  const { scene, status } = useStudio()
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
          onClick={() => motion.go(0)}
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
          <button className="menu micro" onClick={() => set({ menu: true })}>
            {t.menu}
            <span aria-hidden />
          </button>
        </div>
      </header>
      <article key={scene} className={'copy s' + scene}>
        {scene === 0 && (
          <div className="eyebrow micro">
            <i />
            {t.descriptor}
          </div>
        )}
        <h1>
          {current.lines.map((l, i) => (
            <span key={l}>
              {l}
              {i === current.lines.length - 1 && scene !== 4 && <em>.</em>}
            </span>
          ))}
        </h1>
        {scene === 3 && (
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
        {scene === 1 && status === 'ready' && (
          <button
            className="micro interact"
            onPointerDown={() => (motion.hold = true)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') motion.hold = true
            }}
            onKeyUp={() => (motion.hold = false)}
            onBlur={() => (motion.hold = false)}
          >
            <span className="circle">+</span>
            {t.disperse}
          </button>
        )}
        {scene === 4 && <Contact />}
      </article>
      {scene === 2 && <Projects />}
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
      <footer>
        <button className="scroll micro" onClick={() => motion.go(scene === 4 ? 0 : scene + 1)}>
          <span className="circle">
            <Arrow angle={scene === 4 ? -90 : 90} />
          </span>
          {scene === 4 ? t.top : t.explore}
        </button>
        <div className="chapter micro" aria-live="polite">
          <b>{number(scene)}</b>
          <span>/ {number(scenes.length - 1)}</span>
          <i />
          {current.name}
        </div>
      </footer>
      <div className="progress" />
      <div className="pointer" />
      <Menu />
      {status === 'loading' && (
        <div className="loading micro" role="status">
          {site.name}™<i />
          {t.loading}
        </div>
      )}
    </div>
  )
}

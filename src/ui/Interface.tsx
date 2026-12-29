import { useEffect } from 'react'
import { room } from '@/experience/transition'
import CinemaControls from './CinemaControls'
import Contact from './Contact'
import Projects from './Projects'
import { motion, set, useStudio, useText } from '@/experience/state'
import { number, sceneNumber, site } from '@/config/site'
import { SiteHeader } from './SiteChrome'
import FlipText from './FlipText'
import LabyrinthControls from './LabyrinthControls'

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
export default function Interface() {
  const t = useText(),
    { scenes, areas } = t
  const { scene, status } = useStudio()
  const current = scenes[scene]
  const hasTerminalPeriod = scene !== room.exit
  const boardTitle = scene === room.city || scene === room.human || scene === room.gallery || scene === room.machine
  const boardCopy = scene === room.city || scene === room.gallery
  const [copyLead, ...copyRest] = current.description.split(' ')
  useEffect(() => {
    const updateMetadata = window.setTimeout(() => {
      document.title = site.name + '™ — ' + t.title
      document.querySelector('meta[name="description"]')?.setAttribute('content', t.description)
    }, 250)
    return () => window.clearTimeout(updateMetadata)
  }, [t.title, t.description])
  return (
    <div className="ui">
      <div className="shade" />
      <SiteHeader home />
      <article key={scene} className={'copy s' + (scene === room.labyrinth ? 6 : scene >= room.entrance ? scene - 1 : 0)}>
        <span className="scene-eyebrow micro">{sceneNumber(scene)} / {current.purpose}</span>
        {scene === 0 ? <h1>
          {current.lines.map((l, i) => (
            <span key={l}>
              {boardTitle ? <FlipText text={l} /> : l}
              {i === current.lines.length - 1 && hasTerminalPeriod && <em>.</em>}
            </span>
          ))}
        </h1> : <h2 className="display-title">
          {current.lines.map((l, i) => (
            <span key={l}>
              {boardTitle ? <FlipText text={l} /> : l}
              {i === current.lines.length - 1 && hasTerminalPeriod && <em>.</em>}
            </span>
          ))}
        </h2>}
        <p className="scene-description">
          {boardCopy ? <><FlipText text={copyLead} /> {copyRest.join(' ')}</> : current.description}
        </p>
        {current.action && (
          <button
            className="scene-cta start micro"
            type="button"
            onClick={() => scene === 0 ? set({ brief: true }) : motion.go(current.target ?? room.exit, true)}
          >
            {current.action} <Arrow angle={-45} />
          </button>
        )}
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
        <Contact showButton={scene === room.exit} />
      </article>
      {scene === room.city && <CinemaControls ready={status === 'ready'} />}
      {scene === room.labyrinth && <LabyrinthControls />}
      <Projects />
      <nav className="rail" aria-label={t.nav}>
        {scenes.map(({ name }, i) => (
          <button
            key={name}
            aria-label={sceneNumber(i) + ' ' + name}
            aria-current={i === scene ? 'step' : undefined}
            className="micro"
            onClick={() => motion.go(i)}
          >
            <span>{sceneNumber(i)}</span>
            <i />
          </button>
        ))}
      </nav>
      <div className="progress" />
      <div className="pointer" />
      {status === 'loading' && (
        <div className="loading micro" role="status">
          {t.loading}<i />
        </div>
      )}
    </div>
  )
}

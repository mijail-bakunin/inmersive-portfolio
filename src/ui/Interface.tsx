import { useEffect } from 'react'
import { room } from '@/experience/transition'
import Contact from './Contact'
import Projects from './Projects'
import { holdPortrait, releasePortrait, motion, useStudio, useText } from '@/experience/state'
import { number, sceneNumber, site } from '@/config/site'
import { SiteHeader } from './SiteChrome'
import FlipText from './FlipText'
import AltarCamera from './AltarCamera'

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
  const boardTitle =
    scene === room.city || scene === room.human || scene === room.gallery || scene === room.machine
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
      <article
        key={scene}
        className={
          'copy ' +
          (scene === room.labyrinth ? 'lab-copy' : 's' + (scene >= room.entrance ? scene - 1 : 0))
        }
      >
        {scene === 0 ? (
          <h1>
            {current.lines.map((l, i) => (
              <span key={l}>
                {boardTitle ? <FlipText text={l} /> : l}
                {i === current.lines.length - 1 && hasTerminalPeriod && <em>.</em>}
              </span>
            ))}
          </h1>
        ) : (
          <h2 className="display-title">
            {current.lines.map((l, i) => (
              <span key={l}>
                {boardTitle ? <FlipText text={l} /> : l}
                {i === current.lines.length - 1 && hasTerminalPeriod && <em>.</em>}
              </span>
            ))}
          </h2>
        )}
        <p className="scene-description">
          {boardCopy ? (
            <>
              <FlipText text={copyLead} /> {copyRest.join(' ')}
            </>
          ) : (
            current.description
          )}
        </p>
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
            onPointerDown={(event) => {
              if (event.button !== 0 || !event.isPrimary) return
              event.currentTarget.setPointerCapture(event.pointerId)
              holdPortrait(event.pointerId)
            }}
            onLostPointerCapture={(event) => releasePortrait(event.pointerId)}
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault()
                holdPortrait(null, e.code)
              }
            }}
            onKeyUp={(e) => releasePortrait(undefined, e.code)}
            onBlur={() => releasePortrait(undefined, motion.faceKey)}
          >
            <span className="circle" aria-hidden>
              +
            </span>
          </button>
        )}
        <Contact showButton={scene === room.exit} />
      </article>
      <AltarCamera />
      <Projects />
      <nav className="rail" aria-label={t.nav}>
        {scenes.map(({ name }, i) => (
          <button
            type="button"
            key={name}
            className="micro"
            aria-label={sceneNumber(i) + ' ' + name}
            aria-current={scene === i ? 'step' : undefined}
            onClick={() => motion.go(i)}
          >
            <span>{sceneNumber(i)}</span>
            <i aria-hidden />
          </button>
        ))}
      </nav>
      <div className="progress" />
      <div className="pointer" />
      {status === 'loading' && (
        <div className="loading micro" role="status">
          {t.loading}
          <i />
        </div>
      )}
    </div>
  )
}

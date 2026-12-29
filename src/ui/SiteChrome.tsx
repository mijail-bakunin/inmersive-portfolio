'use client'

import { useEffect, useRef, type MouseEvent } from 'react'
import Link from 'next/link'
import { motion, set, useStudio, useText } from '@/experience/state'
import { number, sceneNumber, site } from '@/config/site'
import Preferences from './Preferences'
import Sound from './Sound'

function NavArrow({ angle = -45 }: { angle?: number }) {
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

function BrandMark() {
  return (
    <svg width="41" height="32" viewBox="0 0 44 34" fill="currentColor" aria-hidden>
      <path d="M14 1H43L38 9H9ZM9 13H38L33 21H4ZM4 25H33L28 33H0Z" />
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

  function goToScene(event: MouseEvent<HTMLAnchorElement>, index: number) {
    set({ menu: false })
    if (window.location.pathname === '/') {
      event.preventDefault()
      motion.go(index)
    }
  }

  return (
    <dialog
      ref={ref}
      className="scene-menu"
      aria-label={t.menuLabel}
      onCancel={() => set({ menu: false })}
    >
      <button type="button" className="close micro" aria-label={t.close} onClick={() => set({ menu: false })}>
        <span aria-hidden>×</span>
      </button>
      <section className="menu-group">
        <h2 className="menu-heading micro">{t.sceneHeading}</h2>
        <nav aria-label={t.jump}>
          {t.scenes.map(({ name, purpose }, i) => (
            <Link
              href={'/#scene-' + i}
              key={name}
              aria-label={sceneNumber(i) + ' ' + name + ' — ' + purpose}
              aria-current={scene === i ? 'step' : undefined}
              onClick={(event) => goToScene(event, i)}
            >
              <small className="micro">{sceneNumber(i)}</small>
              <span className="menu-link-copy">
                <strong>{name}</strong>
                <em>{purpose}</em>
              </span>
              <NavArrow />
            </Link>
          ))}
        </nav>
      </section>
      <section className="menu-group menu-pages">
        <h2 className="menu-heading micro">{t.pagesHeading}</h2>
        <nav aria-label={t.pagesHeading}>
          {t.pages.filter((page) => page.slug !== 'home').map((page, i) => (
            <Link key={page.slug} href={page.href} onClick={() => set({ menu: false })}>
              <small className="micro">{number(i)}</small>
              <span>{page.name}</span>
              <NavArrow />
            </Link>
          ))}
        </nav>
      </section>
    </dialog>
  )
}

export function SiteHeader({ home = false, contactPage = false }: { home?: boolean; contactPage?: boolean }) {
  const t = useText()
  const { menu, scene } = useStudio()
  return (
    <>
      <header className="site-header">
        {home ? (
          <button
            type="button"
            aria-label={site.name + '™ — ' + t.start}
            className="brand"
            onClick={() => motion.go(0, true)}
          >
            <BrandMark />{site.name}<sup>™</sup>
          </button>
        ) : (
          <Link aria-label={site.name + '™ — ' + t.backHome} className="brand" href="/">
            <BrandMark />{site.name}<sup>™</sup>
          </Link>
        )}
        <div className="tools">
          <Preferences />
          <Sound />
          {home && scene > 0 && scene < 5 ? (
            <button type="button" className="header-cta micro" onClick={() => motion.go(5, true)}>
              {t.contactShort}
            </button>
          ) : home || contactPage ? null : (
            <Link className="header-cta micro" href="/contact">{t.contactShort}</Link>
          )}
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
      <SceneMenu />
    </>
  )
}

function SocialIcon({ id }: { id: string }) {
  if (id === 'linkedin') return <svg viewBox="0 0 24 24" aria-hidden><path d="M5.2 8.7H2.5V21h2.7V8.7ZM3.85 7.1a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM21.5 13.9c0-3.7-2-5.4-4.7-5.4-2.2 0-3.2 1.2-3.7 2V8.7h-2.7V21h2.7v-6.1c0-1.6.3-3.2 2.3-3.2s2 1.9 2 3.3V21h2.8l.3-7.1Z" /></svg>
  if (id === 'x') return <svg viewBox="0 0 24 24" aria-hidden><path d="M18.8 2H22l-7 8 8.2 12h-6.4l-5-7.3L5.4 22H2.2l7.5-8.6L1.8 2h6.5l4.5 6.7L18.8 2Zm-1.1 17.9h1.8L7.7 4H5.8l11.9 15.9Z" /></svg>
  if (id === 'instagram') return <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle className="icon-fill" cx="17.7" cy="6.5" r="1" /></svg>
  if (id === 'facebook') return <svg viewBox="0 0 24 24" aria-hidden><path d="M14.2 21v-8.2H17l.4-3.2h-3.2v-2c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H8v3.2h2.8V21h3.4Z" /></svg>
  if (id === 'youtube') return <svg viewBox="0 0 24 24" aria-hidden><rect x="2.5" y="5" width="19" height="14" rx="4" /><path className="icon-fill" d="m10 8.7 5.7 3.3-5.7 3.3V8.7Z" /></svg>
  return <svg viewBox="0 0 24 24" aria-hidden><path d="M12 2.3a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 0 1 1.9 1.4 2.4 1.1.1-.7.4-1.1.7-1.4-2.2-.3-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.8-2.3 4.6-4.5 4.9.4.3.7.8.7 1.7v2.6c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.3Z" /></svg>
}

export function SiteFooter({ className = '' }: { className?: string }) {
  const t = useText()
  return (
    <footer className={'site-footer ' + className}>
      <span className="footer-brand micro">© {site.year} {site.name}™</span>
      <nav className="footer-socials" aria-label={t.socialsLabel}>
        {site.socials.map(({ id, url }) => {
          const label = t.socialLabels[id as keyof typeof t.socialLabels]
          const configured = /^https:\/\//.test(url)
          return configured ? (
            <a key={id} href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}>
              <SocialIcon id={id} />
            </a>
          ) : (
            <span key={id} className="social-placeholder" role="img" aria-label={label + ' — ' + t.unconfigured} title={label}>
              <SocialIcon id={id} />
            </span>
          )
        })}
      </nav>
    </footer>
  )
}

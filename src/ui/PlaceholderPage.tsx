'use client'

import Image from 'next/image'
import { useEffect } from 'react'
import { site } from '@/config/site'
import { bindPreferences } from '@/experience/preferences'
import { useText } from '@/experience/state'
import Contact from './Contact'
import { SiteFooter, SiteHeader } from './SiteChrome'
import RemoteFonts from './RemoteFonts'
import FlipText from './FlipText'

export default function PlaceholderPage({ slug }: { slug: string }) {
  const t = useText()
  const page = t.pages.find((item) => item.slug === slug)
  useEffect(() => bindPreferences(false), [])
  useEffect(() => {
    if (!page) return
    const updateMetadata = window.setTimeout(() => {
      document.title = page.title + ' — ' + site.name + '™'
      document.querySelector('meta[name="description"]')?.setAttribute('content', page.description)
    }, 250)
    return () => window.clearTimeout(updateMetadata)
  }, [page])
  if (!page) return null

  return (
    <main className="site-page">
      <RemoteFonts />
      <div className="page-grain" aria-hidden="true" />
      <SiteHeader />
      <div className="page-content">
        <section className="page-hero" aria-labelledby="page-title">
          <div className="page-copy">
            <h1 id="page-title" aria-label={page.title + '.'}>
              <FlipText text={page.title} />
              <em>.</em>
            </h1>
            <p className="page-description">{page.description}</p>
            <p className="page-body">{page.body}</p>
            {slug === 'contact' && <Contact />}
          </div>
          <figure className="page-hero-image">
            <Image
              src={page.image}
              alt={page.imageAlt}
              fill
              priority
              sizes="(max-width: 760px) 100vw, 54vw"
            />
          </figure>
        </section>
        <section className="page-sections" aria-label={page.name}>
          {slug === 'about' && (
            <header className="page-section-heading">
              <p className="page-eyebrow micro">{t.aboutServicesLabel}</p>
              <h2>{t.aboutServicesTitle}</h2>
            </header>
          )}
          {page.sections.map((section, index) => (
            <article className="page-section" key={section.title}>
              <div className="page-section-copy">
                <p className="page-eyebrow micro">
                  {String(index + 1).padStart(2, '0')} / {section.eyebrow}
                </p>
                <h2 aria-label={section.title}>
                  <FlipText text={section.title} />
                </h2>
                <p>{section.body}</p>
              </div>
              <figure className="page-section-image">
                <Image
                  src={section.image}
                  alt={section.imageAlt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 760px) 100vw, 52vw"
                />
              </figure>
            </article>
          ))}
        </section>
        {slug === 'about' && (
          <section className="page-process" aria-labelledby="page-process-title">
            <header className="page-process-heading">
              <p className="page-eyebrow micro">{t.aboutProcessLabel}</p>
              <h2 id="page-process-title">{t.aboutProcessTitle}</h2>
              <p>{t.aboutProcessDescription}</p>
            </header>
            <ol className="page-process-steps">
              {t.aboutProcess.map((step, index) => (
                <li className="page-process-step" key={step.title}>
                  <span className="page-process-number" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
        {slug === 'about' && (
          <section className="page-people" aria-labelledby="page-people-title">
            <header className="page-people-heading">
              <p className="page-eyebrow micro">{t.aboutPeopleLabel}</p>
              <h2 id="page-people-title">{t.aboutPeopleTitle}</h2>
              <p>{t.aboutPeopleDescription}</p>
            </header>
            <ol className="page-people-list">
              {t.aboutPeople.map((person, index) => (
                <li className="page-person" key={person.name}>
                  <span className="page-person-number" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3>{person.name}</h3>
                  <p className="page-person-role">{person.role}</p>
                  <p className="page-person-description">{person.description}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      <SiteFooter className="page-footer" />
    </main>
  )
}

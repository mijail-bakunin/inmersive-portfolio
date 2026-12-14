import { useEffect, useRef, useState } from 'react'
import { set, useStudio, useText } from '@/experience/state'
import { site } from '@/config/site'
import { Arrow } from './Interface'

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email) ? site.email : null
const socials = [
  [site.networks[0], site.linkedin],
  [site.networks[1], site.instagram],
  [site.networks[2], site.github],
]
export default function Contact() {
  const t = useText()
  const open = useStudio((s) => s.brief)
  const ref = useRef<HTMLDialogElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const [draft, write] = useState(''),
    [message, notify] = useState('')
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft)
      notify(t.copied)
    } catch {
      editor.current?.select()
      notify(t.selected)
    }
  }
  return (
    <>
      <p className="closing">
        {t.closing[0]}
        <br />
        {t.closing[1]}
      </p>
      <button className="start micro" onClick={() => set({ brief: true })}>
        {t.contact} <Arrow angle={-45} />
      </button>
      <div className="social micro">
        {email && <a href={'mailto:' + email}>{t.email}</a>}
        {socials.map(
          ([name, url]) =>
            /^https:\/\//.test(url) && (
              <a key={name} href={url} target="_blank" rel="noreferrer">
                {name}
              </a>
            ),
        )}
      </div>
      <dialog
        ref={ref}
        className="brief"
        aria-label={t.brief}
        data-scroll-inner
        onCancel={() => set({ brief: false })}
      >
        <button className="close micro" onClick={() => set({ brief: false })}>
          {t.close} <span>×</span>
        </button>
        <h2>{t.contact}</h2>
        <label htmlFor="idea">{t.idea}</label>
        <textarea
          id="idea"
          ref={editor}
          value={draft}
          onChange={(e) => {
            write(e.target.value)
            notify('')
          }}
          placeholder={t.placeholder}
        />
        {!email && <p>{t.draft}</p>}
        <div className="pair">
          <button className="start micro" disabled={!draft.trim()} onClick={copy}>
            {t.copy}
          </button>
          {email && (
            <a
              className="start micro"
              href={
                'mailto:' +
                email +
                '?subject=' +
                encodeURIComponent(t.brief) +
                '&body=' +
                encodeURIComponent(draft)
              }
            >
              {t.openEmail}
            </a>
          )}
        </div>
        <p role="status">{message}</p>
      </dialog>
    </>
  )
}

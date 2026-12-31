'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { set, useStudio, useText } from '@/experience/state'
import { site } from '@/config/site'
import { Arrow } from './Interface'

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email) ? site.email : null

type ExchangeRate = { rate: number; asOf: string | null }

function isExchangeRate(value: unknown): value is ExchangeRate {
  return (
    typeof value === 'object' &&
    value !== null &&
    'rate' in value &&
    typeof value.rate === 'number' &&
    Number.isFinite(value.rate) &&
    value.rate > 0 &&
    'asOf' in value &&
    (typeof value.asOf === 'string' || value.asOf === null)
  )
}

function currency(value: number, code: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    maximumFractionDigits: 0,
  }).format(value)
}

export default function Contact({ showButton = true }: { showButton?: boolean }) {
  const t = useText()
  const open = useStudio((s) => s.brief)
  const ref = useRef<HTMLDialogElement>(null)
  const [message, notify] = useState('')
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null)
  const [rateState, setRateState] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle')
  const locale = t.language === 'Español' ? 'es-AR' : 'en-US'
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setRateState('loading')
    void fetch('/api/exchange-rate', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data: unknown = await response.json()
        if (!response.ok || !isExchangeRate(data)) throw new Error('Exchange rate unavailable')
        return data
      })
      .then((data) => {
        setExchangeRate(data)
        setRateState('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setRateState('unavailable')
      })
    return () => controller.abort()
  }, [open])

  function budgetLabel(band: (typeof t.budgetBands)[number]) {
    if (!exchangeRate || (band.lower === 0 && band.upper === 0)) return band.label
    let arsRange = ''
    if (band.lower === 0 && band.upper > 0) {
      arsRange =
        (locale === 'es-AR' ? 'hasta ' : 'up to ') +
        currency(band.upper * exchangeRate.rate, 'ARS', locale)
    } else if (band.lower > 0 && band.upper === 0) {
      arsRange =
        (locale === 'es-AR' ? 'desde ' : 'from ') +
        currency(band.lower * exchangeRate.rate, 'ARS', locale)
    } else if (band.lower > 0 && band.upper > 0) {
      arsRange =
        currency(band.lower * exchangeRate.rate, 'ARS', locale) +
        '–' +
        currency(band.upper * exchangeRate.rate, 'ARS', locale)
    }
    return band.label + ' · ' + arsRange
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    if (!email) {
      notify(t.emailNotConfigured)
      return
    }
    const values = new FormData(form)
    const body = [
      t.nameLabel + ': ' + String(values.get('name') ?? ''),
      t.emailFieldLabel + ': ' + String(values.get('email') ?? ''),
      t.projectTypeLabel + ': ' + String(values.get('type') ?? ''),
      ...(t.budgetBands.find((band) => band.value === String(values.get('budget') ?? ''))
        ? [
            t.budgetLabel +
              ': ' +
              t.budgetBands.find((band) => band.value === String(values.get('budget') ?? ''))?.label,
          ]
        : []),
      ...(exchangeRate
        ? [
            t.budgetEmailReference +
              ': 1 USD = ' +
              currency(exchangeRate.rate, 'ARS', locale) +
              (exchangeRate.asOf ? ' · ' + exchangeRate.asOf : ''),
          ]
        : []),
      '',
      String(values.get('message') ?? ''),
    ].join('\n')
    const subject = String(values.get('type') ?? t.brief)
    window.location.href =
      'mailto:' +
      email +
      '?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body)
    notify(t.emailDraftOpened)
  }

  return (
    <>
      {showButton && (
        <>
          <button className="start micro" type="button" onClick={() => set({ brief: true })}>
            {t.contact} <Arrow angle={-45} />
          </button>
          {email && (
            <a className="contact-email micro" href={'mailto:' + email}>
              {t.emailLabel} ↗
            </a>
          )}
        </>
      )}
      <dialog
        ref={ref}
        className="brief"
        aria-label={t.brief}
        data-scroll-inner
        onCancel={() => set({ brief: false })}
      >
        <button
          type="button"
          className="close"
          aria-label={t.close}
          onClick={() => set({ brief: false })}
        >
          <span aria-hidden>×</span>
        </button>
        <h2>{t.contact}</h2>
        <form className="contact-form" onSubmit={submit}>
          <label htmlFor="contact-name">{t.nameLabel}</label>
          <input id="contact-name" name="name" autoComplete="name" required />
          <label htmlFor="contact-email">{t.emailFieldLabel}</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="contact-type">{t.projectTypeLabel}</label>
          <select id="contact-type" name="type" required defaultValue="">
            <option value="" disabled>
              {t.projectTypeLabel}
            </option>
            {t.projectTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <label htmlFor="contact-budget">{t.budgetLabel}</label>
          <select
            id="contact-budget"
            name="budget"
            defaultValue=""
            aria-describedby="contact-budget-note"
          >
            <option value="">{t.budgetPlaceholder}</option>
            {t.budgetBands.map((band) => (
              <option key={band.value} value={band.value}>
                {budgetLabel(band)}
              </option>
            ))}
          </select>
          <p className="budget-note" id="contact-budget-note" aria-live="polite">
            {rateState === 'loading' && t.budgetRateLoading}
            {rateState === 'unavailable' && t.budgetRateUnavailable}
            {rateState === 'ready' && exchangeRate && (
              <>
                {t.budgetRateLabel}: 1 USD = {currency(exchangeRate.rate, 'ARS', locale)}
                {exchangeRate.asOf ? ' · ' + exchangeRate.asOf : ''} ·{' '}
                <a href={site.exchangeRateUrl} target="_blank" rel="noreferrer">
                  {t.budgetSourceLabel}
                </a>
              </>
            )}
          </p>
          <p className="budget-disclaimer">{t.budgetDisclaimer}</p>
          <label htmlFor="contact-message">{t.messageLabel}</label>
          <textarea
            id="contact-message"
            name="message"
            required
            minLength={10}
            placeholder={t.placeholder}
          />
          <button className="start micro" type="submit">
            {t.sendBrief} <Arrow angle={-45} />
          </button>
        </form>
        <p className="form-status" role="status" aria-live="polite">
          {message}
        </p>
      </dialog>
    </>
  )
}

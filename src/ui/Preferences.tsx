import { catalog, locales, type Locale } from '@/config/site'
import { set, useStudio, useText } from '@/experience/state'

export default function Preferences() {
  const { light, locale } = useStudio()
  const t = useText()
  return (
    <div className="preferences">
      <label className="language micro" data-locale={locale}>
        <span className="language-code" aria-hidden>
          {locale.toUpperCase()}
        </span>
        <svg aria-hidden width="10" height="6" viewBox="0 0 10 6">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" />
        </svg>
        <select
          aria-label={t.languageLabel}
          title={t.languageLabel}
          value={locale}
          onChange={(e) => set({ locale: e.currentTarget.value as Locale })}
        >
          {locales.map((code) => (
            <option lang={code} key={code} value={code}>
              {catalog[code].language}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="theme"
        aria-label={light ? t.dark : t.light}
        title={light ? t.dark : t.light}
        onClick={() => set({ light: !light })}
      >
        <svg
          aria-hidden
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
        >
          {light ? (
            <path d="M20.7 14A9.2 9.2 0 0 1 10 3.3 9.1 9.1 0 1 0 20.7 14Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4.25" />
              <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.22 4.22l2.1 2.1m11.36 11.36 2.1 2.1M4.22 19.78l2.1-2.1M17.68 6.32l2.1-2.1" />
            </>
          )}
        </svg>
      </button>
    </div>
  )
}

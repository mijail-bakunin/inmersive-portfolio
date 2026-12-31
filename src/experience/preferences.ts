import { catalog, initialLocale, locales, site } from '@/config/site'
import { get, set, useStudio } from './state'

// Storage may be unavailable in embedded or private browsing contexts.
export function bindPreferences(fixed: boolean) {
  let locale = initialLocale,
    light = false
  if (!fixed)
    try {
      const saved = localStorage.getItem('strata.locale')
      locale = locales.find((code) => code === saved) ?? initialLocale
      light = localStorage.getItem('strata.theme') === 'light'
    } catch {
      /* The preferences still work for the current page. */
    }
  set({ locale, light })
  const reflect = () => {
    const { locale, light } = get()
    document.documentElement.lang = locale
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    document.title = site.name + '™ — ' + catalog[locale].title
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', catalog[locale].description)
  }
  reflect()
  return useStudio.subscribe((s, prev) => {
    if (s.light === prev.light && s.locale === prev.locale) return
    reflect()
    if (!fixed)
      try {
        localStorage.setItem('strata.locale', s.locale)
        localStorage.setItem('strata.theme', s.light ? 'light' : 'dark')
      } catch {
        /* Keep the in-memory selection. */
      }
  })
}

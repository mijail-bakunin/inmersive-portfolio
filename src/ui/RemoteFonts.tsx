'use client'

import { useEffect } from 'react'

export default function RemoteFonts() {
  useEffect(() => {
    const stylesheet = document.createElement('link')
    stylesheet.rel = 'stylesheet'
    stylesheet.href =
      'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600&display=swap'
    stylesheet.media = 'print'
    stylesheet.onload = () => {
      stylesheet.media = 'all'
    }
    document.head.appendChild(stylesheet)
    return () => stylesheet.remove()
  }, [])

  return null
}

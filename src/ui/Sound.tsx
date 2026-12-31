import { useRef, useEffect, useState } from 'react'
import { useStudio, set, useText } from '@/experience/state'
import { Ambience } from '@/audio/ambience'
export default function Sound() {
  const t = useText()
  const { audio, volume } = useStudio()
  const sound = useRef<Ambience | null>(null)
  const [unavailable, fail] = useState(false)
  useEffect(
    () => () => {
      sound.current?.dispose()
      sound.current = null
    },
    [],
  )
  const toggle = async () => {
    try {
      sound.current ??= new Ambience()
      await sound.current.toggle()
    } catch (e) {
      console.error('Audio unavailable', e)
      set({ audio: false })
      fail(true)
    }
  }
  return (
    <div className="audio">
      <button
        type="button"
        className="sound"
        onClick={toggle}
        aria-label={unavailable ? t.unavailable : t.ambience}
        aria-pressed={audio}
        disabled={unavailable}
      >
        <span className="bars" aria-hidden>
          {[6, 12, 17, 10, 14, 6].map((h, i) => (
            <i key={i} style={{ height: h }} />
          ))}
        </span>
      </button>
      {audio && (
        <input
          type="range"
          min="0"
          max="1"
          step=".01"
          value={volume}
          aria-label={t.volume}
          onChange={(e) => set({ volume: e.currentTarget.valueAsNumber })}
        />
      )}
    </div>
  )
}

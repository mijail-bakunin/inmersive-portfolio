import { Leva, useControls } from 'leva'
import { useEffect, useState } from 'react'
import { motion, get, set, useText } from '@/experience/state'
import { levels, options } from '@/config/quality'

export default function Diagnostics() {
  const t = useText(),
    d = t.diagnostics
  const [stats, record] = useState('')
  useControls(d.renderer, {
    quality: {
      label: t.quality,
      options: Object.fromEntries(t.levels.map((name, i) => [name, i - 1])),
      value: -1,
      onChange: (v: number) => set({ quality: v < 0 ? get().quality : v, manual: v >= 0 }),
    },
    curve: {
      label: d.curve,
      value: options.curve,
      min: 0,
      max: 0.78,
      onChange: (v: number) => {
        options.curve = v
      },
    },
    grain: {
      label: d.grain,
      value: options.grain,
      min: 0,
      max: 0.18,
      onChange: (v: number) => {
        options.grain = v
      },
    },
    parallax: {
      label: d.parallax,
      value: options.parallax,
      min: 0,
      max: 3,
      onChange: (v: number) => {
        options.parallax = v
      },
    },
    exposure: {
      label: d.exposure,
      value: options.exposure,
      min: 0.3,
      max: 2,
      onChange: (v: number) => {
        options.exposure = v
      },
    },
  })
  useEffect(() => {
    const id = setInterval(() => {
      const q = levels[get().quality]
      record(
        [
          t.levels[get().quality + 1],
          motion.fps + ' fps',
          motion.dpr.toFixed(2) + ' dpr',
          d.scene + ' ' + (get().scene + 1),
          motion.draws + ' ' + d.calls,
          motion.triangles + ' ' + d.triangles,
          motion.textures + ' ' + d.textures,
          motion.geometries + ' ' + d.geometries,
          q.dust + ' ' + d.dust,
        ].join(' · '),
      )
    }, 550)
    return () => clearInterval(id)
  }, [t, d])
  return (
    <>
      <Leva />
      <output className="diagnostics">{stats}</output>
    </>
  )
}

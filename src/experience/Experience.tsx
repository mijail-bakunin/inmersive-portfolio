'use client'
import dynamic from 'next/dynamic'
import { Component, type ReactNode } from 'react'
import { motion, set, useStudio } from './state'
import { useJourney } from './useJourney'
import { room } from './transition'
import Interface from '@/ui/Interface'
const World = dynamic(() => import('./World'), { ssr: false })

const Diagnostics =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('@/ui/Diagnostics'), { ssr: false })
    : null
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error) {
    console.error(error)
    set({ status: 'static' })
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export default function Experience() {
  useJourney()
  const { status, scene, hover, still, debug, reduced } = useStudio()
  return (
    <main
      id="journey"
      data-state={status}
      data-reduced={reduced}
      data-scene={scene}
      className={still ? 'still' : ''}
    >
      <div
        className={'stage ' + (scene === room.gallery && hover !== null ? 'selectable' : '')}
        aria-hidden="true"
        onPointerMove={() => {
          motion.label = null
        }}
        onPointerDown={() => {
          if (scene === room.human) motion.hold = true
        }}
        onClick={(e) => {
          if (scene === room.gallery && status === 'ready')
            motion.pick = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2]
        }}
      >
        {status !== 'static' ? (
          <Guard>
            <World />
          </Guard>
        ) : (
          <div className={scene === room.city ? 'poster city-poster' : 'poster p' + (scene - 1)} />
        )}
      </div>
      <Interface />
      {debug && Diagnostics && <Diagnostics />}
    </main>
  )
}

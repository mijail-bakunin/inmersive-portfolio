'use client'
import dynamic from 'next/dynamic'
import { Component, type ReactNode } from 'react'
import { motion, set, useStudio } from './state'
import { useJourney } from './useJourney'
import { progressFromPosition, room, stops } from './transition'
import Interface from '@/ui/Interface'
import { SiteFooter } from '@/ui/SiteChrome'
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
  const { status, scene, hover, still, debug, reduced, exploring, labNear } = useStudio()
  return (
    <main
      id="journey"
      data-state={status}
      data-reduced={reduced}
      data-scene={scene}
      data-layout={scene === room.labyrinth ? 6 : scene >= room.entrance ? scene - 1 : 0}
      data-exploring={exploring}
      data-lab-near={labNear}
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
        {status === 'loading' && <div className="loading-poster city-poster" aria-hidden="true" />}
        {status !== 'static' ? (
          <Guard>
            <World />
          </Guard>
        ) : (
          <div className={scene === room.city ? 'poster city-poster' : scene === room.labyrinth ? 'poster lab-poster' + (labNear ? ' lab-altar-poster' : '') : 'poster p' + (scene - 2)} />
        )}
      </div>
      <div className="scene-anchors" aria-hidden="true">
        {stops.map((index) => (
          <span
            key={index}
            id={'scene-' + index}
            style={{ top: progressFromPosition(index) * 760 + 'svh' }}
          />
        ))}
      </div>
      <Interface />
      <SiteFooter className="journey-footer" />
      {debug && Diagnostics && <Diagnostics />}
    </main>
  )
}

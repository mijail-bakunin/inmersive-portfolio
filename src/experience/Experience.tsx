'use client'
import dynamic from 'next/dynamic'
import { Component, type ReactNode } from 'react'
import { holdPortrait, releasePortrait, motion, set, useStudio } from './state'
import { useJourney } from './useJourney'
import { progressFromPosition, room, stops, journeyVh } from './transition'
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
  const { status, scene, hover, still, debug, reduced } = useStudio()
  return (
    <main
      id="journey"
      style={{ height: journeyVh + 100 + 'svh' }}
      data-state={status}
      data-reduced={reduced}
      data-scene={scene}
      data-layout={scene === room.labyrinth ? 6 : scene >= room.entrance ? scene - 1 : 0}
      className={still ? 'still' : ''}
    >
      <div
        className={'stage ' + (scene === room.gallery && hover !== null ? 'selectable' : '')}
        aria-hidden="true"
        onPointerMove={() => {
          motion.label = null
        }}
        onPointerDown={(event) => {
          if (scene !== room.human || event.button !== 0 || !event.isPrimary) return
          event.currentTarget.setPointerCapture(event.pointerId)
          holdPortrait(event.pointerId)
        }}
        onLostPointerCapture={(event) => releasePortrait(event.pointerId)}
        onContextMenu={(event) => {
          if (scene === room.human) event.preventDefault()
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
          <div
            className={
              scene === room.city
                ? 'poster city-poster'
                : scene === room.labyrinth
                  ? 'poster lab-poster'
                  : 'poster p' + (scene - 2)
            }
          />
        )}
      </div>
      <div className="scene-anchors" aria-hidden="true">
        {stops.map((index) => (
          <span
            key={index}
            id={'scene-' + index}
            style={{ top: progressFromPosition(index) * journeyVh + 'svh' }}
          />
        ))}
      </div>
      <Interface />
      <SiteFooter className="journey-footer" />
      {debug && Diagnostics && <Diagnostics />}
    </main>
  )
}

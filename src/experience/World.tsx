import { useEffect, useRef } from 'react'
import { PerspectiveCamera, Timer, WebGLRenderer, WebGLRenderTarget } from 'three'
import { Renderer } from './Renderer'
import { get, set } from './state'
import { levels } from '@/config/quality'

export default function World() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    })
    const camera = new PerspectiveCamera(50, 1, 0.07, 260)
    const first = new WebGLRenderTarget(1, 1)
    const second = new WebGLRenderTarget(1, 1)
    const engine = new Renderer(first, second)
    const timer = new Timer()
    timer.connect(document)

    // Resize just before rendering. Changing quality in the middle of a frame
    // would erase the drawing buffer before the browser presents it.
    let width = canvas.clientWidth
    let height = canvas.clientHeight
    let resized = true
    const observer = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width
      height = entry.contentRect.height
      resized = true
    })
    observer.observe(canvas)
    const lost = (e: Event) => {
      e.preventDefault()
      gl.setAnimationLoop(null)
      set({ status: 'static' })
    }
    canvas.addEventListener('webglcontextlost', lost)
    gl.setAnimationLoop(() => {
      try {
        timer.update()
        if (!width || !height) return
        const dpr = Math.max(0.8, Math.min(window.devicePixelRatio, levels[get().quality].dpr))
        if (resized || dpr !== gl.getPixelRatio()) {
          gl.setDrawingBufferSize(width, height, dpr)
          resized = false
        }
        engine.render(gl, camera, timer.getDelta())
      } catch (error) {
        console.error('Rendering failed', error)
        gl.setAnimationLoop(null)
        set({ status: 'static' })
      }
    })

    return () => {
      gl.setAnimationLoop(null)
      canvas.removeEventListener('webglcontextlost', lost)
      observer.disconnect()
      timer.dispose()
      engine.dispose()
      first.dispose()
      second.dispose()
      gl.dispose()
    }
  }, [])

  return <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%' }} />
}

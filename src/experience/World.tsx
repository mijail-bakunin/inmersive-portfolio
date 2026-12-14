import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type PerspectiveCamera, UnsignedByteType } from 'three'
import { useFBO } from '@react-three/drei/core/Fbo'
import { Renderer } from './Renderer'
import { get, set, useStudio } from './state'
import { levels } from '@/config/quality'

function Stage() {
  const engine = useRef<Renderer | null>(null)
  const gl = useThree((s) => s.gl)
  const a = useFBO(1, 1, { type: UnsignedByteType })
  const b = useFBO(1, 1, { type: UnsignedByteType })
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault()
      set({ status: 'static' })
    }
    gl.domElement.addEventListener('webglcontextlost', lost)
    const r = new Renderer(a, b)
    engine.current = r
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', lost)
      r.dispose()
      engine.current = null
    }
  }, [gl, a, b])
  useFrame(({ gl, camera }, dt) => {
    try {
      engine.current?.render(gl, camera as PerspectiveCamera, dt)
    } catch (e) {
      console.error('Rendering failed', e)
      if (get().status !== 'static') set({ status: 'static' })
    }
  }, 1)
  return null
}
export default function World() {
  const quality = useStudio((s) => s.quality)
  return (
    <Canvas
      gl={{ alpha: false, antialias: false, powerPreference: 'high-performance' }}
      dpr={[0.8, levels[quality].dpr]}
      camera={{ near: 0.07, far: 110 }}
    >
      <Stage />
    </Canvas>
  )
}

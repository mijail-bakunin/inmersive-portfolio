import * as T from 'three'
import { Kit } from '@/geometry/kit'
import { levels } from '@/config/quality'
import { rng } from '@/lib/math'
import { skullVertex, skullFragment, skullDustVertex, skullDustFragment } from '@/shaders/skull'

function sampleBone(positions: Float32Array, normals: Float32Array) {
  const triangles = positions.length / 9
  const areas = new Float64Array(triangles)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  let total = 0
  for (let i = 0; i < triangles; i++) {
    const j = i * 9
    a.fromArray(positions, j)
    b.fromArray(positions, j + 3).sub(a)
    c.fromArray(positions, j + 6).sub(a)
    total += b.cross(c).length()
    areas[i] = total
  }
  const count = levels[2].points
  const points = new Float32Array(count * 3),
    directions = new Float32Array(count * 3),
    seeds = new Float32Array(count * 3)
  const random = rng(783)
  for (let i = 0; i < count; i++) {
    const target = random() * total
    let lo = 0,
      hi = triangles - 1
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (areas[mid]! < target) lo = mid + 1
      else hi = mid
    }
    const root = Math.sqrt(random()),
      v = random()
    const weights = [1 - root, root * (1 - v), root * v]
    for (let axis = 0; axis < 3; axis++) {
      let p = 0,
        n = 0
      for (let corner = 0; corner < 3; corner++) {
        const index = lo * 9 + corner * 3 + axis
        p += positions[index]! * weights[corner]!
        n += normals[index]! * weights[corner]!
      }
      points[i * 3 + axis] = p
      directions[i * 3 + axis] = n
      seeds[i * 3 + axis] = random()
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(points, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(directions, 3))
  geometry.setAttribute('seed', new T.BufferAttribute(seeds, 3))
  return geometry
}

export function attachSkull(k: Kit, parent: T.Group, amount: { value: number }) {
  const bodyMaterial = k.shader(skullFragment, { amount }, skullVertex)
  const body = new T.Mesh(new T.BufferGeometry(), bodyMaterial)
  body.visible = false
  body.frustumCulled = false
  parent.add(body)
  const dustMaterial = k.shader(skullDustFragment, { amount }, skullDustVertex)
  dustMaterial.transparent = true
  dustMaterial.depthWrite = false
  const dust = new T.Points(new T.BufferGeometry(), dustMaterial)
  dust.visible = false
  dust.frustumCulled = false
  dust.renderOrder = 3
  parent.add(dust)
  const controller = new AbortController()
  const state = { ready: false }
  k.disposers.push(() => controller.abort())
  const low = matchMedia('(max-width: 760px)').matches || navigator.hardwareConcurrency < 5
  void fetch('/generated/skull' + (low ? '-low' : '') + '.bin', { signal: controller.signal })
    .then(async (response) => {
      if (!response.ok) throw new Error('Could not load the generated skull')
      return response.arrayBuffer()
    })
    .then((buffer) => {
      const data = new DataView(buffer)
      const magic = String.fromCharCode(...new Uint8Array(buffer, 0, 4))
      const count = data.getUint32(4, true)
      if (magic !== 'SKL1' || count % 3 || buffer.byteLength !== 8 + count * 12)
        throw new Error('Invalid skull geometry')
      const positions = new Float32Array(count * 3),
        normals = new Float32Array(count * 3)
      for (let i = 0; i < count; i++)
        for (let axis = 0; axis < 3; axis++) {
          positions[i * 3 + axis] = data.getInt16(8 + i * 12 + axis * 2, true) / 16000
          normals[i * 3 + axis] = data.getInt16(14 + i * 12 + axis * 2, true) / 32767
        }
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
      geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
      const particles = sampleBone(positions, normals)
      if (controller.signal.aborted) {
        geometry.dispose()
        particles.dispose()
        return
      }
      body.geometry.dispose()
      dust.geometry.dispose()
      body.geometry = geometry
      dust.geometry = particles
      state.ready = true
    })
    .catch((error: unknown) => {
      if (!controller.signal.aborted) console.error('Could not prepare the generated skull', error)
    })
  return {
    get ready() {
      return state.ready
    },
    update(progress: number, quality: number) {
      body.visible = state.ready && progress > 0.46 && progress < 1
      dust.visible = state.ready && progress > 0.82 && progress < 1
      dust.geometry.setDrawRange(0, levels[quality]!.points)
    },
  }
}

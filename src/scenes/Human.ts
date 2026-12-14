import * as T from 'three'
import { Kit } from '@/geometry/kit'
import { bust } from '@/geometry/anatomy'
import { get, motion } from '@/experience/state'
import { common } from '@/shaders/environment'
import { faceVertex, faceFragment, dustFragment } from '@/shaders/face'
import { levels } from '@/config/quality'
import { rng } from '@/lib/math'

export function human(k: Kit) {
  const head = k.group([2.57, 3.82, 1])
  const parts = bust(innerWidth < 720)
  const params = { cursor: { value: new T.Vector2() }, pressure: { value: 0 }, amount: { value: 0 } }
  const materials = [0, 1, 2, 3].map((i) => {
    const mat = k.shader(faceFragment, { ...params, part: { value: i } }, faceVertex)
    mat.side = T.DoubleSide
    return mat
  })
  parts.forEach((g, i) => {
    const part = i < 2 || i >= 14 ? 0 : [5, 11].includes(i) ? 2 : [6, 12].includes(i) ? 3 : 1
    head.add(new T.Mesh(g, materials[part]))
  })
  const proxy = k.mesh(
    new T.SphereGeometry(1, 32, 24).scale(1.12, 1.84, 1.2).translate(0, 0.19, 0),
    k.flat(),
    [0, 0, 0],
    [1, 1, 1],
    head,
  )
  proxy.visible = false
  k.picks.push({ object: proxy, id: 0 })
  const n = levels[2].points,
    r = rng(537)
  const geo = new T.BufferGeometry()
  for (const key of ['position', 'normal', 'seed'])
    geo.setAttribute(key, new T.BufferAttribute(new Float32Array(n * 3), 3))
  // Each particle starts on the original mesh, independent of frame rate or play direction.
  for (let i = 0; i < n; i++) {
    const sample = r(),
      g =
        parts[
          sample < 0.63
            ? 0
            : sample < 0.8
              ? 15
              : sample < 0.85
                ? 14
                : sample < 0.96
                  ? 1
                  : 2 + Math.floor(r() * 12)
        ]
    const j = Math.floor(r() * g.attributes.position.count)
    for (const key of ['position', 'normal'])
      (geo.attributes[key] as T.BufferAttribute).copyAt(i, g.attributes[key] as T.BufferAttribute, j)
    geo.attributes.seed.setXYZ(i, r(), r(), r())
  }
  const dust = k.shader(dustFragment, params, faceVertex)
  dust.defines = { DUST: 1 }
  dust.transparent = true
  dust.depthWrite = false
  dust.blending = T.AdditiveBlending
  const particles = new T.Points(geo, dust)
  particles.frustumCulled = false
  head.add(particles)
  k.glow([2.6, 3.9, -1.7], 12, 12, 0.37, [0.41, 0.32, 0.54])
  k.glow([0.91, 2.03, 0], 4.8, 1.7, 0.22)
  // A curved drafting grid behind the sculpture emerges on the travelling shots.
  const vault = k.shader(
    common +
      `
    uniform float phase;
    void main(){
      vec2 s=p.xy-vec2(1.7+phase*2.1,4.);
      vec2 a=s*.69*(1.+.0029*dot(s,s));
      vec2 q=abs(fract(a)-.5)/max(fwidth(a),vec2(.0001));
      float line=1.-smoothstep(.1,.93,min(q.x,q.y));
      float falloff=1.-smoothstep(4.,15.,length(s));
      float gain=(.068+.55*smoothstep(.04,.42,abs(phase)))*falloff;
      gl_FragColor=vec4(vec3(1.),line*gain);
    }`,
  )
  vault.depthWrite = false
  vault.transparent = true
  vault.blending = T.AdditiveBlending
  k.plane([0, 4, -5], 52, 30, vault)
  k.dust(89)
  const yaw =
    process.env.NODE_ENV === 'development' ? new URLSearchParams(location.search).get('yaw') : null
  k.ticks.push((time, dt, offset) => {
    const active = k.active && !get().menu
    const target =
      active && motion.hold ? 1 : 0.26 * T.MathUtils.smoothstep(Math.abs(offset), 0.11, 0.38)
    const amount = params.amount
    amount.value = T.MathUtils.damp(amount.value, target, get().reduced ? 18 : target ? 1.75 : 3.7, dt)
    k.dispersed = amount.value
    if (amount.value < 0.002) amount.value = 0
    params.pressure.value = T.MathUtils.damp(
      params.pressure.value,
      active && motion.over && motion.inside && !get().reduced ? 1 : 0,
      6,
      dt,
    )
    if (active && motion.over) params.cursor.value.set(motion.contactX, motion.contactY)
    particles.visible = true
    dust.blending = get().light ? T.NormalBlending : T.AdditiveBlending
    geo.setDrawRange(0, levels[k.quality].points)
    const narrow = 1 - T.MathUtils.smoothstep(innerWidth / innerHeight, 0.52, 1.39)
    head.scale.setScalar(1.36 - 0.355 * narrow)
    head.position.y = 3.71 + 0.435 * narrow
    head.rotation.y = yaw ? Number(yaw) : -0.48 + 0.255 * narrow + offset * 2.24 - k.take * 0.68
    head.rotation.z = -0.065 + 0.05 * offset
    head.rotation.x = 0.059 + 0.056 * Math.sin(offset * 6) - k.take * 0.091
  })
}

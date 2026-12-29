import { SphereGeometry } from 'three'
import { trace, contour } from '@/geometry/trace'
import { Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { rng } from '@/lib/math'

export function witness(k: Kit, x: number, z: number, scale = 1) {
  const g = k.group([x, 0, z])
  g.scale.setScalar(scale)
  const m = k.surface(3, 0.48)
  k.ball([0, 1.63, 0], [0.091, 0.126, 0.106], m, g, 16)
  k.tube([0, 1.5, 0], 0.061, 0.14, m, g, 12)
  k.ball([0, 1.19, 0], [0.195, 0.36, 0.127], m, g, 16)
  k.tube([0, 1, 0], 0.164, 0.28, m, g, 12)
  for (const i of [-1, 1]) {
    k.ball([0.081 * i, 0.7, 0], [0.088, 0.313, 0.096], m, g, 12)
    k.ball([0.096 * i, 0.26, 0], [0.055, 0.253, 0.058], m, g, 12)
    k.ball([0.097 * i, 0.042, -0.037], [0.066, 0.047, 0.123], m, g, 12)
    k.ball([i * 0.19, 1.26, 0], [0.062, 0.217, 0.068], m, g, 12).rotation.z = i * 0.127
    k.ball([i * 0.226, 0.98, 0], [0.044, 0.185, 0.054], m, g, 12)
  }
}
export function mist(k: Kit, pos: V, width: number, strength: number) {
  const mat = k.shader(
    common +
      `
   uniform float strength;
   void main(){
    vec2 uv=st*vec2(2.,.61)+vec2(time*.012,.0);
    float f=cloud(uv+cloud(uv*.72).r*.19).r;
    float w=pow(max(0.,1.-length((st-.5)*2.)),1.8);
    gl_FragColor=vec4(mix(vec3(.71,.71,.72),fire,.26),w*f*f*strength);
   }`,
    { strength: { value: strength } },
  )
  mat.transparent = true
  mat.depthWrite = false
  mat.blending = 2
  k.plane(pos, width, width * 0.23, mat)
}

export function entrance(k: Kit, environment = true) {
  if (environment) {
    k.ground()
    k.sky()
    k.dust()
  }
  const soot = k.surface(0, 0.34),
    slab = k.surface(0, 0.59),
    lit = k.surface(0, 0.95)
  k.box([0.6, 12.29, -2.63], [0.5, 8.1, 0.22], soot)
  // Interlocking, stepped masses leave a narrow light shaft and a deep sky opening.
  k.box([-6.2, 7.3, -3.8], [12.3, 14.6, 4], slab)
  k.box([-0.43, 7.2, -2.03], [1.76, 14.4, 1.16], soot)
  k.box([1.49, 8, -3.85], [1.46, 16, 4.48], lit)
  k.box([0.6, 4.12, -2.62], [0.3, 8.24, 0.18], k.flat([1, 0.72, 0.4]))
  k.box([0.6, 4.1, -1.88], [0.13, 8.2, 0.2], k.flat([1, 0.74, 0.48]))
  k.glow([0.6, 4.2, -1.34], 2.9, 14, 1.32)
  k.glow([0.6, 3.9, -1.32], 0.87, 12, 1.55)
  k.box([-7.66, 7.3, 1.75], [5.6, 15, 4.75], soot)
  k.box([-6.5, 8.25, 2.63], [10.8, 2.85, 4.2], slab).rotation.y = -0.26
  k.box([9.4, 6.3, -2.5], [2.94, 13, 4.9], lit)
  k.box([10.55, 5, 2], [2.54, 14, 7.55], soot)
  k.box([7.46, 10.08, -3.73], [11.8, 2.79, 3.34], slab).rotation.y = 0.26
  k.box([5.7, 7.45, -7.73], [9.9, 1.69, 2.81], lit).rotation.y = 0.14
  k.box([3.38, 3.2, -7.14], [0.83, 6.4, 1.53], lit)
  k.box([8.54, 4.3, -10.3], [2.43, 9.5, 3.21], slab)
  k.box([2.6, 3.62, -15], [12, 1.7, 3.2], lit)
  k.box([6.37, 2.1, -14.1], [1.55, 5.8, 2.1], slab)
  const r = rng(867),
    blocks: [V, V][] = []
  for (let i = 0; i < 23; i++) {
    const h = r() * 7 + 1
    blocks.push([
      [r() * 36 - 18, h / 2, -18 - r() * 11],
      [1 + 3 * r(), h, 2 + r() * 2],
    ])
  }
  k.boxes(blocks, lit)
  const steps: [V, V][] = [],
    lines: [V, V][] = []
  for (let i = 0; i < 13; i++) {
    const h = 0.132 * (i + 1),
      x = -2.76 - 0.119 * i,
      z = 3.54 - i * 0.374
    steps.push([
      [x, h * 0.5, z],
      [8.7, h, 0.38],
    ])
    lines.push([
      [x + 4.08, h - 0.021, z + 0.194],
      [0.52, 0.022, 0.01],
    ])
  }
  k.boxes(steps, slab)
  k.boxes(lines, k.flat([0.95, 0.28, 0.064]))
  k.box([-0.1, 0.165, -2.2], [6.9, 0.33, 2.6], soot)
  k.box([-0.4, 0.36, -2.21], [5.2, 0.2, 2.52], soot)
  k.box([-0.1, 0.45, -0.93], [4.78, 0.023, 0.014], k.flat())
  k.box([8, 0.41, -1.18], [3, 0.82, 5.3], slab)
  k.box([9, 0.84, -1.3], [3.92, 0.48, 4.1], soot)
  k.box([7.9, 0.63, 1.48], [2.65, 0.034, 0.02], k.flat())
  const rail: [V, V][] = []
  for (let i = 0; i < 12; i++)
    rail.push([
      [-5 + i * 0.45, 2, -1.05],
      [0.024, 0.59, 0.024],
    ])
  for (let i = 0; i < 3; i++)
    rail.push([
      [-2.54, 1.83 + 0.148 * i, -1.05],
      [4.98, 0.02, 0.025],
    ])
  k.boxes(rail, k.surface(2, 0.72))
  const orb = k.ball([4.58, 3.52, 0.14], [1.86, 1.86, 1.86], k.surface(1, 0.85), k.root, 96)
  const sensor = k.ball([4.58, 3.52, 0.14], [1.86, 1.86, 1.86], k.flat(), k.root, 24)
  sensor.visible = false
  k.picks.push({ object: sensor, id: 0 })
  trace(k, [0, 0, 0], 'orbit', orb)
  contour(k, orb, new SphereGeometry(1.014, 42, 26), 0.39)
  const shaft = k.shader(
    common +
      `
    void main(){
      float l=st.x-.29*st.y;
      float stripes=texture2D(rock,vec2(l*.85+time*.001,.51)).r;
      float intensity=smoothstep(.24,.61,stripes)*smoothstep(.0,.53,st.y)*(1.-smoothstep(.05,.37,abs(l-.36)));
      gl_FragColor=vec4(vec3(.99),.33*intensity);
    }
  `,
  )
  shaft.depthWrite = false
  shaft.transparent = true
  shaft.blending = 2
  k.plane([4.1, 4.6, -1.36], 10, 9.8, shaft)
  k.ticks.push((t, dt, offset) => {
    orb.rotation.set(-offset * 0.83, t * 0.053 + offset * 1.97, -0.27 + offset * 0.66)
    orb.position.y = 3.52 + Math.sin(t * 0.54) * 0.076
    sensor.position.copy(orb.position)
    sensor.rotation.copy(orb.rotation)
  })
  witness(k, 2.79, 1.21, 0.54)
  mist(k, [3.8, 0.47, -0.45], 18, 2.8)
  mist(k, [5, 0.22, 2.1], 12, 0.87)
  k.glow([1.55, 1.26, 0.3], 8, 5, 1)
  k.glow([2.39, 0.52, 0.8], 5, 1.66, 0.7)
}

/*
import { horizon } from './Horizon'

export function entrance(k: Kit) {
  horizon(k)
  k.root.position.z = -18
}*/

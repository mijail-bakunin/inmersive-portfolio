import { trace } from '@/geometry/trace'
import * as T from 'three'
import { Kit } from '@/geometry/kit'
import { rng } from '@/lib/math'
import { witness, mist } from './Entrance'
import { common } from '@/shaders/environment'
export function exit(k: Kit) {
  k.ground()
  k.sky()
  k.dust(2)
  const stone = k.surface(0, 0.36),
    edge = k.flat([1, 0.68, 0.27])
  const x = 3.3,
    r = 2.59,
    h = 7.02
  for (const sign of [-1, 1]) {
    const side = x + sign * r
    k.box([side + 10 * sign, 6, -2.1], [20, 12, 2], stone)
    k.box([side + sign * 13, 6, 5.93], [16, 12, 14.13], k.surface(0, 0.4))
    k.box([side, h / 2, -1], [0.098, h, 0.18], edge)
    k.glow([side, h / 2, -0.69], 2.42, 16, 1.98)
    k.glow([side, h / 2, -0.76], 0.62, 14, 1.7)
    k.glow([side, 0.12, -0.37], 2.7, 1.69, 2)
  }
  k.box([x, h + 3, -2.11], [8, 6, 2], stone)
  k.box([x, 9.3, 4], [32, 1, 17], stone)
  k.box([x, h, -1], [r * 2 + 0.1, 0.099, 0.18], edge)
  k.glow([x, h, -0.7], 13, 2.5, 1.58)
  k.glow([x, h, -0.68], 10, 0.6, 1.54)
  k.box([x, 0.042, -1.03], [r * 2, 0.083, 0.14], edge)
  k.glow([x, 0.05, -0.57], 10, 0.86, 1.67)
  trace(k, [x, 0, -0.9], 'threshold')
  // A procession of wire portals recedes beyond the actual stone doorway.
  const gates: number[] = []
  for (let i = 0; i < 24; i++) {
    const z = -1.18 - i * 0.47
    gates.push(-r, 0, z, -r, h, z, -r, h, z, r, h, z, r, h, z, r, 0, z)
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.Float32BufferAttribute(gates, 3))
  const exposure = k.shader(
    `
    uniform float phase,time,proximity;
    varying float depth;
    void main(){
      float band=exp(-abs(depth-2.4-abs(phase)*20.-sin(time*.7))*.57);
      gl_FragColor=vec4(vec3(.96),.038+(.16+proximity*.82+abs(phase)*1.49)*band);
    }
  `,
    {},
    `
    varying float depth;
    void main(){
      depth=-position.z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,
  )
  exposure.transparent = true
  exposure.blending = T.AdditiveBlending
  exposure.depthWrite = false
  const tunnel = new T.LineSegments(lines, exposure)
  tunnel.position.x = x
  k.root.add(tunnel)
  const sensor = k.plane([x, h / 2, -0.88], r * 2, h, k.flat())
  sensor.visible = false
  k.picks.push({ object: sensor, id: 0 })
  const sun = k.shader(
    common +
      `
 void main(){
   vec2 uv=st+vec2(.003*time,0.);
   float cloudbank=cloud(uv*1.77+cloud(uv).r*.16).r;
   float height=abs(st.y-.19);
   float land=step(st.y,.196+.031*texture2D(rock,st.xx*.71).r);
   vec3 color=mix(vec3(1.,.84,.658),vec3(.17,.165,.22),smoothstep(.025,.37,height+cloudbank*.28));
   color+=pow(cloudbank,2.)*.24;
   color=mix(color,vec3(.23,.191,.18)+cloudbank*.162,land);
   gl_FragColor=vec4(color,1.);
 }`,
  )
  k.plane([x, 6.16, -14], 25, 17, sun)
  const random = rng(248)
  const geo = k.geometry('rocks', () => new T.DodecahedronGeometry(1))
  for (let i = 0; i < 43; i++) {
    const s = random() ** 3 * 1.37 + 0.075
    const shard = k.mesh(
      geo,
      k.surface(0, 0.52),
      [x + (i % 2 ? -1 : 1) * (3.11 + random() * 2.81), 0.13 * s, 0.38 + random() * 5.3],
      [s, s * 1.45, s],
    )
    shard.rotation.set(random(), random(), random())
  }
  witness(k, x + 0.32, -0.22, 0.92)
  mist(k, [x, 0.24, -3], 14, 1.24)
}

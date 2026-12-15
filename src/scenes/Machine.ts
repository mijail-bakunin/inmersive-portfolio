import { assembly, assemblyLayout } from '@/geometry/assembly'
import { trace, contour } from '@/geometry/trace'
import * as T from 'three'
import { Kit, type V } from '@/geometry/kit'
import { gear, robot } from '@/geometry/mechanical'
import { mist } from './Entrance'
import { common } from '@/shaders/environment'
import { areaCount } from '@/config/site'
import { motion } from '@/experience/state'

const { PI, sin, cos } = Math
export function machine(k: Kit) {
  k.ground()
  k.dust(28)
  const metal = k.surface(2, 0.74),
    dark = k.surface(0, 0.29),
    led = k.flat([0.72, 0.19, 0.055])
  const cx = assemblyLayout.center
  const frames: [V, V][] = [],
    rails: [V, V][] = [],
    lights: [V, V][] = []
  for (let i = -6; i <= 7; i++) {
    frames.push([
      [i * 2.48, 5, -10.8],
      [0.22, 14, 0.24],
    ])
    for (let j = 0; j < 3; j++) {
      const y = 1 + j * 3.05
      rails.push(
        [
          [i * 2.48, y + 1.5, -7.75],
          [0.052, 3.32, 0.052],
        ],
        [
          [i * 2.48, y, -7.9],
          [2.55, 0.042, 0.052],
        ],
      )
      if (i % 3 === 0)
        lights.push([
          [i * 2.48, y, -7.83],
          [1.32, 0.035, 0.04],
        ])
    }
  }
  k.box([0, 6.5, -16], [50, 16, 0.42], k.surface(0, 0.48))
  for (const i of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const p = new T.CatmullRomCurve3([
        new T.Vector3(cx + i * (4.13 + j * 0.4), -0.1, -4),
        new T.Vector3(cx + i * (4.13 + j * 0.4), 6.9 + j * 0.32, -4),
        new T.Vector3(cx + i * 5, 8 + j * 0.32, -3.7),
        new T.Vector3(cx + i * 14, 8 + j * 0.29, 4),
      ])
      k.mesh(new T.TubeGeometry(p, 48, 0.072, 8, false), metal, [0, 0, 0], [1, 1, 1])
    }
    for (let j = 0; j < 3; j++)
      rails.push([
        [cx + i * 6.3, 7 + j * 0.28, 0],
        [10, 0.064, 0.22],
      ])
    lights.push([
      [cx + i * 6.3, 6.88, 0],
      [9, 0.012, 0.055],
    ])
  }
  // The reactor uses a transparent Fresnel shell. Only the surface is shaded.
  const shell = k.shader(
    common +
      `
 void main(){
    float f=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-p))),3.);
    float bands=pow(.5+.5*sin(st.x*232.+time*.43),30.);
    gl_FragColor=vec4(vec3(.38,.33,.31),.035+.48*f+.052*bands);
 }`,
  )
  shell.transparent = true
  shell.depthWrite = false
  k.tube([cx, 4.25, 0], 1.29, 5.56, shell)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.48
    rails.push([
      [cx + 1.49 * cos(a), 4.5, 1.49 * sin(a)],
      [0.038, 6, 0.038],
    ])
  }
  k.tube([cx, 0.77, 0], 2.6, 1.49, dark, k.root, 48)
  k.tube([cx, 9.25, 0], 1.78, 4.36, metal)
  const rings = [gear(k, [cx, 1.65, 0], 2.18, 1), gear(k, [cx, 6.58, 0], 1.86, -1)]
  for (const y of [0.19, 0.66, 1.22, 1.94, 6.29, 6.84, 7.34]) {
    const r = y < 1.5 ? 2.64 : y < 2.1 ? 1.72 : 1.54
    k.tube([cx, y, 0], r, 0.084, metal, k.root, 64)
    k.tube([cx, y + 0.08, 0], r * 0.99, 0.022, led, k.root, 64)
  }
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * 2 * PI
    const x = cx + cos(a) * 2.56,
      z = sin(a) * 2.56
    k.tube([x, 0.814, z], 0.214, 1.61, metal)
    k.tube([x, 1.48, z], 0.24, 0.038, led)
    const piston = k.tube([x, 1.684, z], 0.108, 0.72, metal)
    k.ticks.push((t) => (piston.position.y = 1.71 + 0.32 * sin(t * 1.16 + a)))
  }
  const core = k.mesh(new T.OctahedronGeometry(1), k.surface(2, 0.86), [cx, 4, 0], [1, 1, 1])
  const wire = new T.LineSegments(
    new T.EdgesGeometry(core.geometry),
    new T.LineBasicMaterial({ color: new T.Color(0.48, 0.2, 0.12), transparent: true, opacity: 0.48 }),
  )
  core.add(wire)
  const sensor = k.tube([cx, 4.1, 0], 1.61, 5.45, k.flat())
  sensor.visible = false
  k.picks.push({ object: sensor, id: 0 })
  trace(k, [cx, 4.11, 0], 'coil')
  contour(k, core, new T.OctahedronGeometry(1.028, 7), 0.56)
  const cage = k.tube([cx, 4.17, 0], 1.337, 4.18, shell)
  cage.material = k.shader(
    common +
      `
  uniform float phase;
  void main(){
    vec2 lines=abs(fract(st*vec2(54.,34.))-.5);
    float a=1.-smoothstep(.0,.026,min(lines.x,lines.y));
    float l=st.y-.5-.29*sin(time*.92+phase*8.);
    gl_FragColor=vec4(vec3(.76,.77,.79),a*(.018+.29*exp(-abs(l)*11.)));
  }`,
  )
  cage.material.depthWrite = false
  cage.material.transparent = true
  cage.material.blending = T.AdditiveBlending
  const bloom = k.glow([cx, 4, -1.26], 5.1, 10, 1.42)
  k.glow([cx, 4, -1.24], 2.7, 9, 0.62, [0.54, 0.34, 0.25])
  k.glow([cx, 4, 1.6], 4, 9, 0.24)
  mist(k, [cx, 0.78, -2.2], 24, 1.89)
  const arms = [robot(k, [-1.76, 0.3, 0.38], 1, 1), robot(k, [6.91, 0.3, -0.17], -1, 0.89)]
  for (const dir of [-1, 1]) {
    frames.push([
      [cx + dir * 4.5, 0.18, 0.12],
      [4.6, 0.36, 2.35],
    ])
    for (let i = 0; i < 12; i++) {
      rails.push([
        [cx + dir * (2.9 + i * 0.385), 0.71, 1.28],
        [0.047, 0.94, 0.052],
      ])
    }
    for (const y of [0.66, 0.94, 1.15])
      rails.push([
        [cx + dir * 4.98, y, 1.28],
        [4.22, 0.028, 0.035],
      ])
  }
  assembly(k, cx)
  k.boxes(rails, metal)
  k.boxes(frames, dark)
  k.boxes(lights, led)
  k.ticks.push((t, dt, offset) => {
    const phase = t * 1.16 + offset * 4.5,
      pulse = 0.5 + 0.5 * cos(phase)
    const focus = motion.sector < 0 ? 0 : motion.sector / areaCount
    arms.forEach((fn) => fn(phase + focus * PI))
    rings.forEach((fn) => fn(phase * 0.29))
    core.rotation.set(phase * 0.42 + offset, phase * 0.65 + focus * PI, 0.69)
    core.position.y = 4.07 + 0.24 * sin(phase)
    core.scale.y = 0.82 + 0.54 * pulse
    bloom.scale.x = 5.25 + 0.88 * pulse
  })
}

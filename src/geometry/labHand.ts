import * as T from 'three'
import { type Kit } from './kit'
import { common } from '@/shaders/environment'

type Section = readonly [number, number, number, number, number]

// Elliptical sections follow the wrist and finger curves. The hand is built once.
function loft(sections: readonly Section[], rings = 32, sides = 20) {
  const path = new T.CatmullRomCurve3(sections.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const widths = new T.CatmullRomCurve3(sections.map(([, , , w, h]) => new T.Vector3(w, h, 0)))
  const positions: number[] = [], indices: number[] = []
  const side = new T.Vector3(), up = new T.Vector3(), vertical = new T.Vector3(0, 1, 0)
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, center = path.getPoint(t), tangent = path.getTangent(t)
    const size = widths.getPoint(t)
    side.crossVectors(vertical, tangent).normalize()
    up.crossVectors(tangent, side).normalize()
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2
      const w = Math.max(.001, size.x) * Math.cos(a)
      const h = Math.max(.001, size.y) * Math.sin(a)
      positions.push(center.x + side.x * w + up.x * h,
        center.y + side.y * w + up.y * h, center.z + side.z * w + up.z * h)
      if (i < rings) {
        const p = i * sides + j, next = i * sides + (j + 1) % sides
        indices.push(p, next, p + sides, next, next + sides, p + sides)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function altarHand(k: Kit) {
  const hand = k.group([0, 0, 0])
  const skin = k.shader(common + `
    void main() {
      vec3 N=normalize(n), V=normalize(cameraPosition-p);
      vec3 L=normalize(vec3(-3.,14.,-19.)-p);
      float diffuse=max(dot(N,L),0.);
      float rim=pow(1.-max(dot(N,V),0.),3.);
      float spec=pow(max(dot(N,normalize(L+V)),0.),38.);
      float grain=texture2D(rock,p.xz*3.7+p.y*.3).g-.5;
      vec3 c=vec3(.34,.32,.29)*(.48+diffuse*.72+grain*.045);
      c+=vec3(.69,.66,.60)*(spec*.23+rim*.08);
      if(daylight>.5)c+=vec3(.18);
      gl_FragColor=vec4(c,1.);
    }
  `)
  const nail = k.surface(2, .65)
  const palm = k.geometry('altar-palm', () => loft([
    [0, .043, -.145, .071, .022], [0, .048, -.077, .098, .036],
    [0, .047, .015, .091, .038], [0, .044, .145, .060, .029],
    [0, .077, .32, .072, .043], [0, .18, .59, .093, .063],
    [0, .35, .96, .111, .078],
  ]))
  k.mesh(palm, skin, [0, 0, 0], [1, 1, 1], hand)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .045
    const length = [.105, .137, .128, .099][i]!
    const spread = (i - 1.5) * .009
    const finger = k.geometry('altar-finger-' + i, () => loft([
      [x, .046, -.095, .024, .024],
      [x + spread * .3, .040, -.095 - length * .35, .022, .022],
      [x + spread * .7, .029, -.095 - length * .72, .019, .018],
      [x + spread, .024, -.095 - length, .003, .004],
    ], 16, 16))
    k.mesh(finger, skin, [0, 0, 0], [1, 1, 1], hand)
    k.ball([x + spread * .78, .045, -.095 - length * .78],
      [.012, .0035, .018], nail, hand, 16)
  }
  const thumb = k.geometry('altar-thumb', () => loft([
    [.062, .048, .07, .031, .031], [.102, .039, .025, .027, .026],
    [.139, .029, -.035, .023, .021], [.159, .024, -.092, .003, .004],
  ], 20, 16))
  k.mesh(thumb, skin, [0, 0, 0], [1, 1, 1], hand)
  return hand
}

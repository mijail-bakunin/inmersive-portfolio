import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { rng } from '@/lib/math'

type Glyphs = Record<string, number[][]>
const PI = Math.PI

function graphic(kind: number, glyphs: Glyphs) {
  const random = rng(725 + kind * 97)
  const c = document.createElement('canvas')
  c.width = 512; c.height = 768
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('Cannot draw city graphics')
  const colors = ['#4af0ff', '#fa4aa4', '#ff7840', '#b291ff', '#78ecbd']
  const color = colors[kind % colors.length]!
  if (kind < 5) {
    ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, 512, 768)
    ctx.strokeStyle = color; ctx.fillStyle = color
    ctx.lineWidth = 3; ctx.strokeRect(15, 15, 482, 738)
    ctx.lineWidth = 1; ctx.strokeRect(24, 24, 464, 720)
    const words = ['東京未来', '夜市光電', '都市電力', '未来東京', '光電都市']
    const word = words[kind]!
    for (let i = 0; i < word.length; i++) {
      ctx.save(); ctx.translate(111, 35 + i * 153); ctx.scale(28, 14)
      ctx.lineWidth = .48; ctx.lineCap = 'square'; ctx.lineJoin = 'round'
      ctx.shadowColor = color; ctx.shadowBlur = 8
      for (const path of glyphs[word[i]!] ?? []) {
        ctx.beginPath(); ctx.moveTo(path[0]!, path[1]!)
        for (let n = 2; n < path.length; n += 2) ctx.lineTo(path[n]!, path[n + 1]!)
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.font = 'bold 25px monospace'; ctx.textAlign = 'center'
    ctx.fillText(['STRATA 09', 'NIGHT MARKET', 'POWER GRID', 'FUTURE LAB', 'CITY LINE'][kind]!, 256, 691, 435)
    ctx.font = '14px monospace'; ctx.fillText('SECTOR / ' + (kind + 1) + '  •  2096', 256, 724)
    ctx.globalAlpha = .23
    for (let y = 30; y < 745; y += 5) ctx.fillRect(26, y, 460, 1)
  } else {
    // Layered painted lettering, chips and drips on the concrete.
    const tags = ['NULL', 'KAI', 'ZERO', 'VOID']
    const tag = tags[(kind - 5) % tags.length]!
    ctx.save()
    ctx.translate(250, 380); ctx.rotate(-.12)
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'
    for (let j = 0; j < 4; j++) {
      ctx.strokeStyle = j % 2 ? color : '#18222b'
      ctx.lineWidth = 30 - j * 6
      ctx.font = 'italic 900 150px sans-serif'; ctx.textAlign = 'center'
      ctx.strokeText(tag, 0, 0, 450)
    }
    ctx.fillStyle = color; ctx.font = 'italic 900 150px sans-serif'
    ctx.fillText(tag, 0, 0, 450)
    ctx.lineWidth = 9; ctx.strokeStyle = color
    ctx.beginPath(); ctx.moveTo(-207, 37); ctx.quadraticCurveTo(0, 4, 204, 28)
    ctx.lineTo(147, 63); ctx.stroke()
    for (let i = 0; i < 22; i++) {
      const x = -190 + random() * 380
      ctx.lineWidth = 1 + random() * 4
      ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x + random() * 4, 38 + random() * 91); ctx.stroke()
    }
    ctx.font = 'bold 22px monospace'; ctx.fillText('DISTRICT / 09', 0, 155)
    ctx.restore()
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 9500; i++) {
      ctx.globalAlpha = random() * .55
      ctx.fillRect(random() * 512, random() * 768, random() * 2.5 + .5, random() * 2 + .5)
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function cityDetails(k: Kit, concrete: T.Material, steel: T.Material, glyphs: Glyphs) {
  const ink = new T.MeshStandardMaterial({ color: 0x263039, metalness: .42, roughness: .57 })
  const brass = new T.MeshStandardMaterial({ color: 0x80614b, metalness: .62, roughness: .48 })
  const signs = Array.from({ length: 9 }, (_, i) => {
    const map = k.trackTexture(graphic(i, glyphs))
    return new T.MeshBasicMaterial({ map, transparent: i >= 5, depthWrite: i < 5,
      polygonOffset: true, polygonOffsetFactor: -1 })
  })
  const loader = new T.TextureLoader()
  const paint = k.trackTexture(loader.load('/images/city/paint.webp'))
  paint.colorSpace = T.SRGBColorSpace
  paint.anisotropy = 4
  const painted = new T.MeshStandardMaterial({ map: paint, transparent: true, alphaTest: .1,
    roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  for (const side of [-1, 1]) {
    const wall = k.group([-22 + side * 3.33, 0, 5])
    wall.rotation.y = -side * PI / 2
    const panels: [V, V][] = [], trim: [V, V][] = []
    // Cast concrete reliefs are actual geometry, with shadow gaps and recessed centres.
    for (let y = 2; y < 38; y += 4.4) {
      for (const x of [-3.75, 3.75]) {
        panels.push([[x, y, .035], [1.55, 4.15, .14]])
        trim.push([[x - .68, y, .14], [.055, 3.9, .08]])
        trim.push([[x + .68, y, .14], [.055, 3.9, .08]])
        if (Math.round(y) % 2) {
          for (let j = 0; j < 3; j++) panels.push([[x + j * .28 - .28, y + j * .35 - .45, .18], [.16, 1.5 - j * .26, .2]])
        } else {
          const ring = k.mesh(k.geometry('city-relief-circle', () => new T.TorusGeometry(.48, .065, 6, 36)),
            concrete, [x, y, .17], [1, 1, 1], wall)
          ring.rotation.z = y * .13
        }
      }
    }
    k.boxes(panels, concrete, wall); k.boxes(trim, steel, wall)
    // Service pipes with couplings and brackets.
    for (const x of [-4.65, 4.65]) {
      const pipe = k.tube([x, 19, .34], .14, 38, steel, wall, 14)
      pipe.rotation.z = 0
      for (let y = 1; y < 38; y += 2.2) {
        k.tube([x, y, .34], .205, .11, brass, wall, 14)
        k.box([x, y, .13], [.48, .12, .34], ink, wall)
      }
    }
    // Signage changes along the descent. Keep it attached to the architecture.
    for (let i = 0; i < 5; i++) {
      const y = 3.4 + i * 7.25, x = (i % 2 ? 1 : -1) * .9
      k.box([x, y, .17], [1.82, 4.1, .28], ink, wall)
      k.plane([x, y, .32], 1.66, 3.96, signs[(i + (side > 0 ? 2 : 0)) % 5]!, wall)
      k.glow([x, y, .34], 3.5, 6.5, .22, [[.04,.75,.92],[.9,.05,.35],[1,.25,.06]][i % 3] as V, wall)
      const gx = i % 2 ? -2.55 : 2.55
      k.plane([gx, y - .5, .27], 2.25, 1.1, signs[5 + (i + (side > 0 ? 1 : 0)) % 4]!, wall)
      if (i < 3) k.plane([-gx, y + .7, .31], 2.1, 1.45, painted, wall)
    }
  }
  // Street-level murals on the plaza and approach.
  for (const [x, y, z, w, h, n] of [
    [-30, 2.1, 10.13, 3.8, 3.4, 5], [-15.5, 2.1, 10.13, 3.8, 3.4, 6],
    [-32, 5.6, -2.8, 4.6, 3.2, 7], [-12, 5.2, -2.8, 4.3, 3.2, 8],
  ] as [number,number,number,number,number,number][]) k.plane([x,y,z],w,h,signs[n]!)

  // The supplied figure is isolated from its background and projected in world space.
  const figure = k.trackTexture(loader.load('/images/city/projection.webp'))
  figure.colorSpace = T.SRGBColorSpace
  const projection = k.shader(common + `
    uniform sampler2D figure;
    void main() {
      float scan = .76 + .24 * sin(st.y * 730. - time * 7.);
      float glitch = step(.993, fract(sin(floor(st.y * 43.) * 37.1 + floor(time * 8.)) * 4375.1));
      vec2 uv = st + vec2(glitch * .009 * sin(time * 19.), 0.);
      vec4 c = texture2D(figure, uv);
      float edge = smoothstep(0., .025, st.x) * (1. - smoothstep(.975, 1., st.x));
      gl_FragColor = vec4(c.rgb * 1.6, c.a * scan * edge * .88);
    }
  `, { figure: { value: figure } })
  projection.transparent = true
  projection.depthWrite = false
  projection.side = T.DoubleSide
  projection.blending = T.AdditiveBlending
  for (const [x,y,z,w] of [[-22,21,-6,5.3],[-3,18,-21,5.4]] as [number,number,number,number][]) {
    k.plane([x,y,z], w, w * 740 / 700, projection)
    k.glow([x,y-w*.52,z+.05], w*1.5, w*.56, .5, [.03,.64,.82])
    const emitter = k.tube([x,y-w*.57,z], w*.32, .35, steel, k.root, 24)
    emitter.scale.z *= .65
  }

  // Monumental, original projected sculptures. Layered contours and scan lines give
  // the light volume depth as the camera moves past it.
  const holo = k.shader(common + `
    void main() {
      float scan = .62 + .38 * sin(p.y * 94. - time * 5.);
      float grid = 1. - smoothstep(.01, .045, abs(fract(st.x * 72.) - .5));
      float rows = 1. - smoothstep(.012, .055, abs(fract(st.y * 62.) - .5));
      float rim = pow(1. - abs(dot(normalize(n), normalize(cameraPosition-p))), 2.);
      float pulse = .75 + .25 * sin(p.y * 2.1 - time * 1.4);
      vec3 col = mix(vec3(.035,.72,.83), vec3(.8,.055,.37), .22 + .19 * sin(p.y*.6));
      gl_FragColor = vec4(col, (rim*.48 + grid*.24 + rows*.31) * scan * pulse);
    }
  `)
  holo.transparent = true; holo.depthWrite = false
  holo.side = T.DoubleSide; holo.blending = T.AdditiveBlending
  const ringMat = k.flat([.04,.41,.53])
  const headProfile = [
    [0,0],[.38,.06],[.53,.27],[.63,.57],[.65,.9],[.6,1.21],[.44,1.42],[.17,1.53],[0,1.54],
  ].map(([x,y]) => new T.Vector2(x!,y!))
  const head = k.geometry('city-projection-head', () => new T.LatheGeometry(headProfile, 48))
  const shoulders = k.geometry('city-projection-shoulder', () => new T.LatheGeometry([
    new T.Vector2(.2,0),new T.Vector2(1.35,.14),new T.Vector2(1.15,.5),new T.Vector2(.49,.83),new T.Vector2(.32,1.1),
  ],48))
  for (const [x,y,z,scale] of [[-7,12,-14,3.1],[-36,10,-22,2.3]] as [number,number,number,number][]) {
    const g = k.group([x,y,z]); g.scale.setScalar(scale)
    k.mesh(head, holo, [0,1,0], [1,1,.9], g)
    k.mesh(shoulders, holo, [0,0,0], [1,1,.55], g)
    for (const h of [.04,.42,1.03,2.53]) {
      const ring = k.mesh(k.geometry('city-holo-ring', () => new T.TorusGeometry(1,.009,5,72)),
        ringMat, [0,h,0], [h > 2 ? .75 : 1.15, h > 2 ? .75 : 1.15, 1], g)
      ring.rotation.x = PI / 2
    }
    k.glow([0,.05,0], 3.4, 2.2, .48, [.02,.65,.85], g)
  }


}

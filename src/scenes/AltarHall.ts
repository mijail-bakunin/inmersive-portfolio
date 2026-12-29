import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'

// The top opening casts a raking light across the reliefs. Keep the lower wall
// in shadow and let the polished inner lip pick up the line of the aperture.
const hallStone =
  common +
  `
  uniform float castStone;
  void main(){
    vec3 N=normalize(n), V=normalize(cameraPosition-p);
    vec3 a=abs(N);
    vec2 q=a.y>.72?p.xz:(a.x>.7?p.zy:p.xy);
    vec3 slab=texture2D(rock,q*.19).rgb;
    vec3 sand=texture2D(rock,q*vec2(.76,.54)).rgb;
    float runoff=texture2D(rock,q*vec2(.29,.038)).r;
    float pores=.19*(slab.g-.5)-.26*sand.b;
    float grit=(slab.r-.5)*.58+(sand.r-.5)*.37+pores;
    vec2 cell=abs(fract(q/vec2(3.9,2.6))-.5)*vec2(3.9,2.6);
    float aa=max(fwidth(q.x),fwidth(q.y));
    float joint=1.-smoothstep(.002,.009+aa*.55,min(cell.x,cell.y));
    float tie=1.-smoothstep(.018,.032+aa*.5,length(cell-vec2(1.65,1.03)));
    float damp=.28*(1.-smoothstep(.08,1.55,p.y))+.17*smoothstep(.54,.77,runoff);
    float base=clamp(.82+grit-(.32*joint+.47*tie)*castStone-damp,.13,1.17);
    vec3 L=normalize(vec3(-.45,9.2,14.1)-p);
    float direct=max(0.,dot(N,L));
    float height=smoothstep(.05,7.,p.y);
    float slot=exp(-sq((abs(p.x+.12*(p.y-3.65))-4.22)*.88));
    float light=.094+.048*height+.295*direct+.082*max(N.y,0.);
    light+=slot*(.06+.18*height)*(.7+.56*runoff);
    float shaft=exp(-abs(p.x)*2.55)*exp(-abs(p.z-9.95)*1.87);
    light+=shaft*(.12+.23*direct);
    float r=length(p.xy-vec2(0.,3.65));
    float socket=exp(-abs(r-2.14)*9.-abs(p.z-9.85)*4.);
    float contact=(.58+.42*smoothstep(0.,1.3,p.y))*(1.-.46*socket);
    float spec=pow(max(dot(N,normalize(V+L)),0.),26.)*(.032+.33*damp);
    vec3 color=vec3(.88,.92,.96)*base*light+spec;
    if(daylight>.5) color=vec3(.69,.67,.64)*base*(.66+light)+spec;
    color*=contact;
    float fog=smoothstep(16.,45.,distance(cameraPosition,p));
    gl_FragColor=vec4(mix(color,mix(vec3(.12,.135,.15),vec3(.76,.74,.70),daylight),fog*.72),1.);
  }`

function columns(k: Kit, parent: T.Group) {
  const stone = k.shader(hallStone, { castStone: { value: 0 } })
  const trim = k.surface(2, 0.58)
  const positions: V[] = [
    [-5.35, 0, 12.1],
    [5.35, 0, 12.1],
    [-5.35, 0, 17.1],
    [5.35, 0, 17.1],
  ]
  const repeat = (geometry: T.BufferGeometry, y: number, material: T.Material) => {
    const mesh = new T.InstancedMesh(geometry, material, positions.length)
    const transform = new T.Matrix4()
    positions.forEach(([x, , z], index) => mesh.setMatrixAt(index, transform.makeTranslation(x, y, z)))
    parent.add(mesh)
  }
  const blocks: [V, V][] = []
  for (const [x, , z] of positions) {
    blocks.push(
      [
        [x, 0.16, z],
        [1.65, 0.32, 1.65],
      ],
      [
        [x, 6.68, z],
        [1.6, 0.22, 1.6],
      ],
    )
  }
  k.boxes(blocks, stone, parent)
  const shaft = k.geometry('altar-fluted-shaft', () => {
    const geometry = new T.CylinderGeometry(0.49, 0.62, 5.65, 200, 14, true)
    const p = geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const a = Math.atan2(z, x)
      const entasis = 1 + 0.023 * Math.cos((y * Math.PI) / 5.65)
      const flute = Math.pow(0.5 + 0.5 * Math.cos(a * 20), 0.76)
      const scale = entasis * (1 - 0.068 * flute)
      p.setXYZ(i, x * scale, y, z * scale)
    }
    geometry.computeVertexNormals()
    return geometry
  })
  repeat(shaft, 3.43, stone)

  // Turn the mouldings from a stone profile so they catch a fine rim of light.
  const profile = (key: string, points: [number, number][]) =>
    k.geometry(
      key,
      () =>
        new T.LatheGeometry(
          points.map(([r, y]) => new T.Vector2(r, y)),
          96,
        ),
    )
  repeat(
    profile('altar-base', [
      [0.72, 0.31],
      [0.72, 0.37],
      [0.68, 0.39],
      [0.68, 0.43],
      [0.73, 0.46],
      [0.74, 0.51],
      [0.71, 0.56],
      [0.62, 0.59],
      [0.61, 0.62],
      [0.65, 0.65],
      [0.65, 0.69],
      [0.6, 0.72],
      [0.53, 0.72],
    ]),
    0,
    stone,
  )
  repeat(
    profile('altar-capital', [
      [0.44, 6.12],
      [0.52, 6.12],
      [0.54, 6.16],
      [0.53, 6.24],
      [0.58, 6.31],
      [0.67, 6.39],
      [0.74, 6.44],
      [0.76, 6.51],
      [0.76, 6.57],
      [0.73, 6.6],
    ]),
    0,
    stone,
  )
  const fillet = k.geometry('altar-column-fillet', () => new T.CylinderGeometry(0.65, 0.65, 0.035, 80))
  repeat(fillet, 0.61, trim)
  repeat(fillet, 6.33, trim)
}

const insetMetal =
  common +
  `
  void main(){
    vec2 q=p.xy-vec2(0.,3.65);
    float r=length(q);
    vec3 grain=texture2D(rock,p.xy*.68).rgb;
    float cut=exp(-abs(fract(r*7.7)-.5)*44.);
    float top=smoothstep(-1.8,2.1,q.y);
    float occlusion=1.-.68*smoothstep(1.59,2.08,r);
    float stripe=exp(-abs(q.x)*3.4)*(.64+.53*grain.r);
    vec3 col=vec3(.052,.059,.064)*(.24+.8*top+.51*grain.r)+.011*cut;
    col+=vec3(.065,.073,.085)*stripe;
    if(daylight>.5) col=col*1.55+vec3(.13);
    gl_FragColor=vec4(col*occlusion,1.);
  }`

const ringMetal =
  common +
  `
  void main(){
    vec3 N=normalize(n), V=normalize(cameraPosition-p);
    vec3 R=reflect(-V,N);
    vec2 q=p.xy-vec2(0.,3.65);
    float patina=texture2D(rock,p.xy*.87).r;
    float rim=pow(1.-sat(dot(N,V)),2.);
    float strip=pow(abs(R.y),12.)+.49*pow(abs(R.x),18.);
    float shine=.115+.16*max(N.y,0.)+.46*strip+.12*rim;
    shine+=.49*exp(-abs(q.x)*5.);
    vec3 color=vec3(1.,.94,.84)*shine*(.68+.58*patina);
    gl_FragColor=vec4(color+vec3(.18*daylight),1.);
  }`

export function altarHall(k: Kit, parent = k.root) {
  const hall = k.group([0, 0, 0], parent)
  const stone = k.shader(hallStone, { castStone: { value: 1 } })
  const trim = k.surface(2, 0.65)
  const blocks: [V, V][] = [
    [
      [0, 8.28, 9.43],
      [17.2, 0.3, 1.35],
    ],
    [
      [0, 7.65, 15.5],
      [0.38, 0.34, 12.5],
    ],
  ]
  const lines: [V, V][] = []
  for (const side of [-1, 1]) {
    blocks.push(
      [
        [side * 6.15, 0.08, 15.4],
        [3.5, 0.16, 12.8],
      ],
      [
        [side * 8.1, 3.8, 15.4],
        [0.7, 7.6, 13],
      ],
      [
        [side * 5.35, 7.15, 15.4],
        [1.5, 0.7, 13.2],
      ],
    )
    lines.push([
      [side * 6.9, 3.9, 9.91],
      [0.035, 7.8, 0.05],
    ])
  }
  k.boxes(blocks, stone, hall)
  k.boxes(lines, trim, hall)
  columns(k, hall)

  const wall = k.geometry('altar-aperture-wall', () => {
    const shape = new T.Shape()
    shape.moveTo(-8.4, 0)
    shape.lineTo(8.4, 0)
    shape.lineTo(8.4, 8.3)
    shape.lineTo(-8.4, 8.3)
    shape.closePath()
    const hole = new T.Path()
    hole.absarc(0, 3.65, 2.08, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    return new T.ExtrudeGeometry(shape, { depth: 0.85, bevelEnabled: false, curveSegments: 80 })
  })
  k.mesh(wall, stone, [0, 0, 9], [1, 1, 1], hall)
  const disc = k.geometry('altar-inset-disc', () => new T.CircleGeometry(2.096, 128))
  k.mesh(disc, k.shader(insetMetal), [0, 3.65, 9.28], [1, 1, 1], hall)
  const metal = k.shader(ringMetal)
  for (const radius of [2.1, 2.24]) {
    const ring = k.geometry(
      'altar-wall-ring-' + radius,
      () => new T.TorusGeometry(radius, radius === 2.1 ? 0.055 : 0.025, 14, 144),
    )
    k.mesh(ring, metal, [0, 3.65, 9.91], [1, 1, 1], hall)
  }
  k.box([0, 3.66, 9.98], [0.045, 4.22, 0.045], k.flat([1.05, 0.93, 0.75]), hall)
  k.glow([0, 3.65, 10.01], 0.64, 6.5, 0.52, [0.92, 0.94, 1], hall)
  k.glow([0, 3.65, 10.02], 2.22, 6.1, 0.29, [0.85, 0.88, 1], hall)
  return hall
}

import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { rng } from '@/lib/math'
import { type CityAssets } from '@/scene/assets.js'

export function cityLandmarks(k: Kit, concrete: T.Material, steel: T.Material, assets: CityAssets) {
  const random = rng(4591)
  const ducts = new T.MeshStandardMaterial({ map: assets.ducts, normalMap: assets.ductNormal,
    roughness: .57, metalness: .55, normalScale: new T.Vector2(.7,.7) })
  // Weathered service cladding on the interior of the canyon.
  for (const side of [-1,1]) {
    const wall = k.group([-22 + side*3.31,0,5])
    wall.rotation.y = -side*Math.PI/2
    for (const y of [5.3, 19.8, 33.9]) {
      k.plane([2.35,y,.24], 1.65, 2.35, ducts, wall)
      k.tube([2.85,y,.38], .11, 2.5, ducts, wall, 14)
    }
  }
  const amber = k.flat([.85, .29, .07])
  const teal = k.flat([.03, .35, .43])
  // Deep cantilevers and diagonal members articulate the skyline at a monumental scale.
  for (const [x, z, h, w] of [[-4,-30,28,9],[22,-40,35,10],[-44,-34,31,9],[7,-48,32,10],[-33,-48,30,8]] as [number, number, number, number][]) {
    k.box([x + 1.3, h + .6, z], [w + 3.8, 1.25, 8.2], concrete)
    k.box([x + 2.2, h + 1.35, z], [w * .78, .28, 7.5], steel)
    k.box([x + 1.5, h + .05, z + 4.12], [w + 3.4, .055, .06], teal)
    for (const dx of [-1, 1]) {
      const strut = k.box([x + dx * (w / 2 + .3), h - 1.3, z + 3.65], [.34, 4.1, .48], steel)
      strut.rotation.z = dx * -.5
    }
    for (let j = 0; j < 4; j++) {
      const y = h * (.22 + j * .19)
      k.box([x - w / 2 - .45, y, z], [1.8, .32, 7.8], concrete)
      k.box([x - w / 2 - .45, y + .18, z + 3.88], [1.65, .05, .06], amber)
    }
  }
  // Fire at service vents, with layered smoke drifting up into the night.
  const flame = k.shader(common + `
    void main() {
      float n=cloud(vec2(st.x*2.6+sin(st.y*5.-time*1.8)*.1,st.y*1.9-time*.65)).r;
      float edge=1.-smoothstep(.05,.45,abs(st.x-.5)/(1.-st.y*.61));
      float a=edge*smoothstep(.29,.62,n)*(1.-smoothstep(.18,1.,st.y));
      vec3 c=mix(vec3(.9,.045,.008),vec3(1.,.62,.12),n*(1.-st.y));
      gl_FragColor=vec4(c,a*.85);
    }`)
  flame.transparent = true; flame.depthWrite = false
  flame.side = T.DoubleSide; flame.blending = T.AdditiveBlending
  const smoke = k.shader(common + `
    void main() {
      float n=cloud(st*vec2(1.8,2.5)+vec2(time*.014,-time*.036)).r;
      float edge=pow(max(0.,1.-length((st-.5)*2.)),1.35);
      vec3 c=mix(vec3(.045,.061,.08),vec3(.18,.10,.07),1.-st.y);
      gl_FragColor=vec4(c,edge*smoothstep(.25,.7,n)*.49);
    }`)
  smoke.transparent = true; smoke.depthWrite = false; smoke.side = T.DoubleSide
  const vents: V[] = [[-28.1, 41.2, 4],[-15.8, 39.2, 4],[-4, 28.4, -30],[22, 35.4, -40],[-44, 31.4, -34],[-33, 30.4, -48],[-27, 4, 1],[-16, 7, -2],[-35, 5, 8]]
  for (const [x,y,z] of vents) {
    k.box([x,y-.2,z], [1.35,.45,1.05], steel)
    k.tube([x,y+.35,z], .42, 1.1, steel, k.root, 16)
    k.tube([x,y+.83,z], .53, .13, concrete, k.root, 16)
    for (let i = 0; i < 3; i++) {
      const f = k.plane([x + (i-1)*.13,y+1.3,z+(i-1)*.22], 1.3, 3.2, flame)
      f.rotation.y = (i-1)*.58
    }
    for (let i = 0; i < 4; i++) {
      const s = k.plane([x + i*.56,y+3.2+i*1.4,z-i*.3], 2.5+i*1.15, 3+i*.7, smoke)
      s.rotation.z = -.16
      s.rotation.y = (i % 2 ? 1 : -1) * .28
    }
    k.glow([x,y+.5,z+.12], 3.4, 3.1, .52, [1,.21,.04])
  }
  const count = 360, positions = new Float32Array(count*3), seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const p = vents[i % vents.length]!
    positions.set([p[0]+(random()-.5)*1.2,p[1],p[2]+(random()-.5)*1.1], i*3)
    seed[i] = random()
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('seed', new T.BufferAttribute(seed, 1))
  const sparks = k.shader(`varying float a; void main(){
    gl_FragColor=vec4(1.,.32,.045,a*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))); }`, {}, `
    uniform float time; attribute float seed; varying float a;
    void main() {
      float life=fract(seed*17.+time*(.11+seed*.13));
      vec3 p=position+vec3(life*life*1.8+sin(seed*75.+time)*life*.35,life*4.,0.);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      a=(1.-life)*.75;
      gl_PointSize=clamp(12./max(1.,-mv.z),1.,3.);
      gl_Position=projectionMatrix*mv;
    }`)
  sparks.transparent = true; sparks.depthWrite = false; sparks.blending = T.AdditiveBlending
  k.root.add(new T.Points(geo, sparks))
}

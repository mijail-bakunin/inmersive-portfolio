import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { type CityAssets } from '@/scene/assets.js'
import { common } from '@/shaders/environment'
import { rng } from '@/lib/math'
import { get } from '@/experience/state'
import { clamp, smooth, cinemaSpan } from '@/experience/transition'

export function cityCinema(k: Kit, assets: CityAssets) {
  const random = rng(7461)
  const metal = new T.MeshStandardMaterial({
    color: 0x46535b,
    map: assets.ducts,
    normalMap: assets.ductNormal,
    metalness: 0.55,
    roughness: 0.55,
  })
  const concrete = new T.MeshStandardMaterial({
    map: assets.concrete,
    normalMap: assets.concreteNormal,
    roughness: 0.74,
  })
  const cyan = k.flat([0.035, 0.27, 0.32])
  const amber = k.flat([1, 0.31, 0.055])
  for (const side of [-1, 1]) {
    const x = -22 + side * 3.23,
      face = x - side * 0.12
    for (const z of [1.1, 3.1, 6.2, 9.3]) {
      k.box([x, 19.5, z], [0.12, 39, 0.12], metal)
      k.tube([face, 19.5, z + 0.27], 0.065, 38.7, metal, k.root, 12)
    }
    for (let y = 1.5; y < 39; y += 7.1) {
      k.box([x, y, 5.2], [0.17, 0.075, 8.8], metal)
      for (const z of [1.2, 9.2])
        k.box([face, y + 0.12, z], [0.045, 0.035, 0.24], side < 0 ? cyan : amber)
    }
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(x, 0.2, 0.5),
      new T.Vector3(x, 8, 0.5),
      new T.Vector3(x, 15, 0.5),
      new T.Vector3(x + side * 0.7, 18, 0.1),
    ])
    k.mesh(new T.TubeGeometry(curve, 36, 0.19, 10, false), metal, [0, 0, 0], [1, 1, 1])
  }
  const platform = k.group([-27.5, 13, -4.1])
  k.box([1.5, 0, 0], [3.6, 0.38, 1.9], metal, platform)
  k.box([1.5, 0.23, 0], [3.45, 0.09, 1.7], concrete, platform)
  for (const z of [-0.78, 0.78]) {
    k.box([1.5, 0.55, z], [3.3, 0.055, 0.055], metal, platform)
    for (const x of [0.1, 1.5, 3.05]) k.box([x, 0.4, z], [0.055, 0.5, 0.055], metal, platform)
  }
  const projection = k.shader(
    common +
      `
    uniform sampler2D diagram;
    void main() {
      float scan = .74 + .26 * sin(st.y * 390. - time * 8.);
      float nearFade = mix(.33,1.,smoothstep(.1,2.8,length(cameraPosition-p)));
      vec4 c = texture2D(diagram, st);
      gl_FragColor=vec4(c.rgb*1.7,c.a*scan*nearFade*.8);
    }`,
    { diagram: { value: assets.hud } },
  )
  projection.transparent = true
  projection.depthWrite = false
  projection.side = T.DoubleSide
  projection.blending = T.AdditiveBlending
  k.plane([-19.2, 28, 18], 9.5, 9.5, projection)
  const ring = k.shader(
    common +
      `
    uniform sampler2D diagram;
    uniform float angle;
    void main() {
      vec2 q=st-.5;
      float c=cos(angle),s=sin(angle);
      vec2 uv=mat2(c,-s,s,c)*q+.5;
      float mask=1.-smoothstep(.43,.49,length(q));
      vec4 col=texture2D(diagram,uv);
      gl_FragColor=vec4(col.rgb*1.5,col.a*mask*(.76+.24*sin(st.y*430.-time*6.)));
    }`,
    { diagram: { value: assets.hudRing }, angle: { value: 0 } },
  )
  ring.transparent = true
  ring.depthWrite = false
  ring.side = T.DoubleSide
  ring.blending = T.AdditiveBlending
  k.plane([-22, 15, -2], 4.7, 4.7, ring)
  const craft = k.group([0, 0, 0])
  const craftMat = new T.MeshBasicMaterial({ map: assets.ship1, alphaTest: 0.32, side: T.DoubleSide })
  k.plane([0, 0, 0], 5.2, (5.2 * 365) / 795, craftMat, craft)
  k.glow([-2, -0.35, 0.02], 2.4, 1.1, 0.55, [0.05, 0.65, 0.9], craft)
  const vapor = k.shader(
    common +
      `
    void main() {
      float edge=pow(max(0.,1.-length((st-.5)*2.)),2.);
      float n=cloud(st*vec2(2.,1.4)+vec2(time*.018,-time*.011)).r;
      gl_FragColor=vec4(.17,.31,.36,edge*n*.31);
    }`,
  )
  vapor.transparent = true
  vapor.depthWrite = false
  vapor.side = T.DoubleSide
  for (const p of [
    [-22, 0.55, 1],
    [-27, 0.6, 9],
    [-16, 0.65, 8],
    [-22, 8, -1],
  ] as V[])
    k.plane(p, 7, 1.7, vapor)
  const count = get().quality === 0 ? 8000 : 24000
  const positions = new Float32Array(count * 6),
    seeds = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const x = (random() - 0.5) * 95,
      y = random() * 48,
      z = 27 - random() * 76
    positions.set([x, y, z, x + 0.026, y - 0.38, z], i * 6)
    seeds[i * 2] = seeds[i * 2 + 1] = random()
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(positions, 3))
  rainGeo.setAttribute('rainSeed', new T.BufferAttribute(seeds, 1))
  const rainMat = k.shader(
    `varying float alpha;
    void main(){gl_FragColor=vec4(.35,.6,.72,alpha);}`,
    {},
    `
    uniform float time;
    attribute float rainSeed;
    varying float alpha;
    void main(){
      vec3 q=position;
      q.y=mod(q.y-time*(7.+rainSeed*5.),48.);
      q.x+=sin(time*.3+rainSeed*18.)*.4;
      float d=distance(cameraPosition,q);
      alpha=.34*smoothstep(.8,2.5,d)*(1.-smoothstep(22.,42.,d));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
  )
  rainMat.transparent = true
  rainMat.depthWrite = false
  const rain = new T.LineSegments(rainGeo, rainMat)
  rain.frustumCulled = false
  k.root.add(rain)
  k.ticks.push((time, _dt, offset) => {
    const t = clamp(offset / cinemaSpan)
    platform.rotation.y = Math.sin(time * 0.12) * 0.11
    ring.uniforms.angle!.value = Math.sin(time * 0.08) * 0.14
    const pass = clamp((t - 0.35) / 0.115)
    craft.visible = t > 0.33 && t < 0.48
    craft.position.set(-31 + pass * 23, 28.4 + Math.sin(pass * Math.PI) * 0.4, 19.1)
    craft.rotation.z = -0.08 + 0.12 * smooth(pass)
  })
}

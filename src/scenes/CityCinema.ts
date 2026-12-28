import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { rng } from '@/lib/math'
import { clamp, smooth, cinemaSpan } from '@/experience/transition'

const PI = Math.PI
export function cityCinema(k: Kit) {
  const random = rng(7461)
  const concrete = k.shader(common + `
    void main() {
      float grit=cloud(p.xy*.23+p.zy*.17).r;
      float pores=texture2D(rock,p.xy*2.3+p.zy*.7).g;
      vec3 N=normalize(n);
      float light=.46+.54*max(0.,dot(N,normalize(vec3(-.5,.8,.6))));
      vec3 col=vec3(.14,.16,.19)*light*(.66+.55*grit+.13*pores);
      float seam=1.-smoothstep(.008,.018+fwidth(p.y)*.5,abs(fract(p.y/2.4)-.5));
      col*=1.-.23*seam;
      float haze=smoothstep(20.,70.,length(cameraPosition-p));
      col=mix(col,vec3(.035,.075,.105),haze*.7);
      if(daylight>.5) col=mix(col,vec3(.65,.66,.66)*light,.7);
      gl_FragColor=vec4(col,1.);
    }`)
  const metal = new T.MeshStandardMaterial({ color: 0x46535b, metalness: .55, roughness: .42 })
  const cyan = k.flat([.035, .27, .32])
  const amber = k.flat([1, .31, .055])

  // Service cores, pipes and rails give the canyon a readable human scale.
  for (const side of [-1, 1]) {
    const x = -22 + side * 3.23
    const face = x - side * .12
    for (const z of [1.1, 3.1, 6.2, 9.3]) {
      k.box([x, 19.5, z], [.12, 39, .12], metal)
      k.tube([face, 19.5, z + .27], .065, 38.7, metal, k.root, 12)
    }
    for (let y = 1.5; y < 39; y += 7.1) {
      k.box([x, y, 5.2], [.17, .075, 8.8], metal)
      for (const z of [1.2, 9.2]) {
        k.box([face, y + .12, z], [.045, .035, .24], side < 0 ? cyan : amber)
      }
    }
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(x, .2, .5), new T.Vector3(x, 8, .5),
      new T.Vector3(x, 15, .5), new T.Vector3(x + side * .7, 18, .1),
    ])
    k.mesh(new T.TubeGeometry(curve, 36, .19, 10, false), metal, [0, 0, 0], [1, 1, 1])
  }
  // A hinged service platform remains attached to the western core.
  const platform = k.group([-27.5, 13, -4.1])
  k.box([1.5,0,0], [3.6,.38,1.9], metal, platform)
  k.box([1.5,.23,0], [3.45,.09,1.7], concrete, platform)
  for (const z of [-.78,.78]) {
    k.box([1.5,.55,z], [3.3,.055,.055], metal, platform)
    for (const x of [.1,1.5,3.05]) k.box([x,.4,z], [.055,.5,.055], metal, platform)
  }
  // A projected transit diagram spans the approach. The camera travels through it.
  const projection = k.shader(common + `
    void main() {
      vec2 q=(st-.5)*2.;
      float r=length(q);
      float line=1.-smoothstep(.004,.014,abs(r-.73));
      line+=1.-smoothstep(.003,.012,abs(r-.48));
      float grid=1.-smoothstep(.008,.027,min(abs(fract(st.x*12.)-.5),abs(fract(st.y*12.)-.5)));
      float crosshair=1.-smoothstep(.003,.009,min(abs(q.x),abs(q.y)));
      float arcs=step(.1,sin(atan(q.y,q.x)*12.+time*.8));
      float scan=.62+.38*sin(st.y*220.-time*8.);
      float a=clamp(line*.8+grid*.14+crosshair*.22+arcs*line*.18,0.,1.)*scan;
      float nearFade=mix(.33,1.,smoothstep(.1,2.8,length(cameraPosition-p)));
      gl_FragColor=vec4(mix(vec3(.02,.63,.75),vec3(.9,.28,.055),step(.96,r)),a*nearFade*.72);
    }`)
  projection.transparent = true
  projection.depthWrite = false
  projection.side = T.DoubleSide
  projection.blending = T.AdditiveBlending
  k.plane([-19.2, 28, 18], 9.5, 9.5, projection)

  // Close flyby with a solid hull, canopy, running lights and exhaust trails.
  const craft = k.group([0, 0, 0])
  const hull = k.mesh(k.geometry('city-craft-hull', () => new T.ConeGeometry(1, 4.2, 5)),
    metal, [0, 0, 0], [.74, 1, .48], craft)
  hull.rotation.z = -PI / 2
  k.ball([.45, .22, 0], [.84, .28, .38], k.surface(1, .48), craft, 16)
  for (const side of [-1, 1]) {
    k.box([-.55, -.09, side * .52], [1.65, .15, .43], metal, craft)
    k.box([-.75, -.05, side * .74], [.72, .07, .045], cyan, craft)
    k.box([-1.54, -.05, side * .47], [.1, .18, .22], amber, craft)
    k.glow([-1.65, -.05, side * .47], 1.3, .8, .8, [.05, .65, .9], craft)
  }

  // Low drifting vapor and layered shafts remain subordinate to the concrete.
  const vapor = k.shader(common + `
    void main() {
      float edge=pow(max(0.,1.-length((st-.5)*2.)),2.);
      float n=cloud(st*vec2(2.,1.4)+vec2(time*.018,-time*.011)).r;
      gl_FragColor=vec4(.17,.31,.36,edge*n*.31);
    }`)
  vapor.transparent = true
  vapor.depthWrite = false
  vapor.side = T.DoubleSide
  for (const p of [[-22, .55, 1], [-27, .6, 9], [-16, .65, 8], [-22, 8, -1]] as V[])
    k.plane(p, 7, 1.7, vapor)
  const shaft = k.shader(common + `
    void main() {
      float edge=pow(max(0.,1.-abs(st.x-.5)*2.),2.);
      float fade=sin(st.y*3.14159);
      float n=cloud(st*vec2(1.3,2.)+time*.012).r;
      gl_FragColor=vec4(.035,.34,.42,edge*fade*n*.085);
    }`)
  shaft.transparent = true
  shaft.depthWrite = false
  shaft.side = T.DoubleSide
  shaft.blending = T.AdditiveBlending
  for (const p of [[-28, 11, 0], [-16, 11, 0], [3, 11, 9], [-6, 9, -9]] as V[])
    k.plane(p, 2.5, 19, shaft)

  // Fine rain in world space. Each streak shares a seed at both endpoints.
  const count = 14500
  const positions = new Float32Array(count * 6)
  const seeds = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const x = (random() - .5) * 95, y = random() * 48, z = 27 - random() * 76
    positions.set([x, y, z, x + .026, y - .38, z], i * 6)
    const seed = random()
    seeds[i * 2] = seeds[i * 2 + 1] = seed
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(positions, 3))
  rainGeo.setAttribute('rainSeed', new T.BufferAttribute(seeds, 1))
  const rainMat = k.shader(`varying float alpha;
    void main(){gl_FragColor=vec4(.35,.6,.72,alpha);}`, {}, `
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
    }`)
  rainMat.transparent = true
  rainMat.depthWrite = false
  const rain = new T.LineSegments(rainGeo, rainMat)
  rain.frustumCulled = false
  k.root.add(rain)

  k.ticks.push((time, _dt, offset) => {
    const t = clamp(offset / cinemaSpan)
    platform.rotation.y = Math.sin(time * .12) * .11
    const pass = clamp((t - .35) / .115)
    craft.visible = t > .33 && t < .48
    craft.position.set(-31 + pass * 23, 28.4 + Math.sin(pass * PI) * .4, 19.1)
    craft.rotation.z = -.08 + .12 * smooth(pass)
  })
}

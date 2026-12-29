import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { labyrinthPlan, cellSize, altarZ } from '@/experience/labyrinthLayout'
import { labMotion } from '@/experience/labyrinthMotion'
import { common } from '@/shaders/environment'
import { rainRipples } from '@/shaders/rain'
import { altarHand } from '@/geometry/labHand'
import { rng } from '@/lib/math'

export function labyrinth(k: Kit) {
  const random = rng(8217)
  // World-space aggregate, formwork joints, tie holes and damp mineral streaks.
  const concrete = k.shader(common + `
    void main() {
      vec3 N=normalize(n), V=normalize(cameraPosition-p);
      vec3 an=abs(N);
      vec2 q=an.y>.7?p.xz:(an.x>.7?p.zy:p.xy);
      vec3 a=texture2D(rock,q*.19).rgb;
      vec3 b=texture2D(rock,q*vec2(.77,.34)).rgb;
      float grit=(a.r-.5)*.58+(b.r-.5)*.34+(a.g-.5)*.19;
      vec2 cell=abs(fract(q/vec2(3.9,2.6))-.5)*vec2(3.9,2.6);
      float aa=max(fwidth(q.x),fwidth(q.y));
      float joint=1.-smoothstep(.002,.009+aa*.55,min(cell.x,cell.y));
      float tie=1.-smoothstep(.018,.032+aa*.5,length(cell-vec2(1.65,1.03)));
      float drip=texture2D(rock,q*vec2(.27,.035)).r;
      float wet=(1.-smoothstep(.05,1.3,p.y))*.22+smoothstep(.57,.72,drip)*.19;
      float albedo=clamp(.78+grit-joint*.30-tie*.54-wet,.12,1.2);
      vec3 L=normalize(vec3(-3.,14.,-19.)-p);
      float direct=max(dot(N,L),0.);
      float pool=exp(-length((p-vec3(0.,3.,-24.))*vec3(.13,.08,.13)));
      float shaft=exp(-abs(p.x+1.7)*.36-abs(p.z-2.)*.20)
        +exp(-abs(p.x-5.)*.35-abs(p.z+10.)*.24);
      float bounce=.13+.13*max(N.y,0.)+.11*max(N.x,0.);
      float spec=pow(max(dot(normalize(L+V),N),0.),32.)*(.025+wet*.34);
      vec3 col=vec3(.89,.91,.93)*albedo*(bounce+direct*(.22+.79*pool+.53*shaft))+spec;
      float fog=smoothstep(17.,48.,length(cameraPosition-p))*.72;
      col=mix(col,vec3(.12,.135,.15),fog);
      if(daylight>.5) col=mix(vec3(.57,.55,.50)*albedo*(.72+.28*direct),vec3(.76,.74,.70),fog*.6);
      gl_FragColor=vec4(col,1.);
    }`)
  const walls: [V, V][] = []
  const caps: [V, V][] = []
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 13; col++) {
      if (labyrinthPlan[row]![col] !== '#') continue
      const x = (col - 6) * cellSize, z = (6 - row) * cellSize
      const height = 7.2 + (row > 3 ? 1.5 : 0) + Math.floor(random() * 3) * .45
      walls.push([[x, height / 2, z], [cellSize, height, cellSize]])
      caps.push([[x, height + .045, z], [cellSize, .09, cellSize]])
    }
  }
  k.boxes(walls, concrete)
  k.boxes(caps, k.surface(2, .55))
  // A deep entry lintel and the chamber enclosing the pool.
  k.box([-3.25, 3.7, 18.8], [3.9, 7.4, 1.35], concrete)
  k.box([3.25, 3.7, 18.8], [3.9, 7.4, 1.35], concrete)
  k.box([0, 7.1, 18.8], [10.4, 1.5, 1.35], concrete)
  for (const x of [-4.15, 4.15])
    k.box([x, 3.1, 23.4], [1.1, 6.2, 8.3], concrete)
  k.box([0, 3.1, 28.1], [9.4, 6.2, 1], concrete)
  k.box([-19.5, 4.8, -22.2], [1, 9.6, 13.4], concrete)
  k.box([19.5, 4.8, -22.2], [1, 9.6, 13.4], concrete)
  k.box([0, 4.8, -29.5], [40, 9.6, 1], concrete)
  // Fluted shafts and a continuous entablature frame the final chamber.
  const metal = k.surface(2, .8)
  const shaft = k.geometry('lab-fluted-shaft', () => {
    const g = new T.CylinderGeometry(1, 1, 1, 192, 1)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      if (Math.hypot(x, z) < .5) continue
      const a = Math.atan2(z, x)
      const r = 1 - .065 * (.5 + .5 * Math.cos(a * 24))
      pos.setXYZ(i, x * r, pos.getY(i), z * r)
    }
    g.computeVertexNormals()
    return g
  })
  for (const x of [-7.8, 7.8]) {
    for (const z of [-19.2, -26.7]) {
      k.box([x, .23, z], [2.1, .46, 2.1], concrete)
      k.tube([x, .54, z], .93, .16, metal)
      k.mesh(shaft, concrete, [x, 4.1, z], [.76, 7, .76])
      k.tube([x, 7.65, z], .95, .22, metal)
      k.box([x, 7.94, z], [2.1, .38, 2.1], concrete)
    }
  }
  k.box([0, 8.25, -26.7], [18, .8, 1.9], concrete)
  // A carved Greek key runs along the lintel in shallow, weathered relief.
  const key: [V, V][] = []
  for (let i = 0; i < 16; i++) {
    const x = -8.4 + i * 1.05
    key.push([[x + .49, 8.42, -25.72], [.95, .055, .08]],
      [[x + .94, 8.20, -25.72], [.055, .45, .08]],
      [[x + .62, 7.99, -25.72], [.68, .055, .08]],
      [[x + .30, 8.12, -25.72], [.055, .29, .08]],
      [[x + .47, 8.25, -25.72], [.36, .055, .08]])
  }
  k.boxes(key, metal)
  // A recessed circular relief and a narrow light well give the chamber a focal axis.
  const recess = k.surface(0, .19)
  k.box([0, 3.65, -28.94], [6.8, 6.7, .18], recess)
  const relief = k.mesh(k.geometry('lab-relief', () => new T.TorusGeometry(2.42, .16, 12, 96)),
    metal, [0, 3.5, -28.77], [1, 1, 1])
  relief.rotation.z = Math.PI / 2
  k.box([0, 3.4, -28.77], [.13, 5.25, .09], k.flat([1, .87, .67]))
  for (const x of [-4.2, 4.2]) {
    k.box([x, 3.4, -28.9], [.32, 6.8, .28], metal)
    k.box([x, 6.8, -28.7], [.35, .12, .16], k.flat([.9, .82, .66]))
  }
  // The Minotaur is an unlit, low stone relief, partly lost in the side wall.
  const bull = k.group([-5.9, 3.65, -28.88])
  const carved = k.surface(0, .43)
  k.ball([0, .13, .06], [.52, .72, .18], carved, bull, 24)
  k.ball([0, -.38, .19], [.35, .42, .22], carved, bull, 24)
  for (const side of [-1, 1]) {
    const brow = k.ball([side * .29, .22, .20], [.29, .12, .13], carved, bull, 20)
    brow.rotation.z = side * .23
    k.ball([side * .16, -.47, .36], [.068, .038, .025], recess, bull, 16)
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(side * .32, .48, .09), new T.Vector3(side * .76, .58, .10),
      new T.Vector3(side * .98, .91, .08), new T.Vector3(side * .96, 1.19, .05),
    ])
    const horn = k.geometry('lab-horn-' + side, () => new T.TubeGeometry(curve, 20, .095, 8, false))
    k.mesh(horn, carved, [0, 0, 0], [1, 1, 1], bull)
    k.ball([side * .96, 1.19, .05], [.045, .08, .045], carved, bull, 16)
  }
  // Lit soffits mark two intersections from a distance.
  for (const [x, z] of [[0, 2.6], [0, -10.4]] as const) {
    k.box([x, 6.7, z], [5.15, .45, 1.1], concrete)
    k.box([x, 6.46, z], [2.25, .035, .48], k.flat([.85, .81, .72]))
  }
  const sky = k.shader(common + `
    void main() {
      vec3 d=normalize(p-cameraPosition);
      float light=pow(max(0.,dot(d,normalize(vec3(-.08,.76,-.55)))),10.);
      vec3 c=mix(vec3(.10,.12,.14),vec3(.36,.39,.41),max(0.,d.y));
      c+=light*vec3(.75,.70,.61);
      if(daylight>.5)c=mix(c,vec3(.83,.81,.76),.68);
      gl_FragColor=vec4(c,1.);
    }`)
  sky.side = T.BackSide
  k.mesh(k.geometry('lab-sky', () => new T.SphereGeometry(95, 32, 20)), sky, [0, 0, 0], [1, 1, 1])

  const water = k.shader(common + rainRipples + `
    uniform sampler2D refl;
    uniform vec2 resolution;
    void main() {
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 q=p.xz;
      vec3 a=texture2D(rock,q*.22+vec2(time*.006,0.)).rgb;
      vec3 b=texture2D(rock,q*vec2(.51,.74)-vec2(0.,time*.009)).rgb;
      vec2 ripple=rainNormal(q,time);
      vec2 warp=vec2(a.r-.5,b.r-.5)*.022+ripple*.025;
      vec2 ref=vec2(uv.x,1.-uv.y)+warp;
      vec3 mirror=texture2D(refl,clamp(ref,.001,.999)).rgb;
      vec3 view=normalize(cameraPosition-p);
      vec3 normal=normalize(vec3(ripple.x*.21,1.,ripple.y*.21)+vec3(a.r-.5,0.,b.r-.5)*.09);
      float fres=pow(1.-max(0.,dot(view,normal)),2.);
      float tile=1.-smoothstep(.002,.012+fwidth(q.x)*.5,
        min(abs(fract(q.x/2.6)-.5),abs(fract(q.y/2.6)-.5)));
      vec3 c=vec3(.035,.042,.047)+(a.r-.5)*.035+mirror*(.23+.53*fres);
      vec3 light=normalize(vec3(-3.,14.,-19.)-p);
      c+=vec3(.65,.62,.56)*pow(max(0.,dot(normal,normalize(light+view))),70.)*.55;
      c+=length(ripple)*.095;
      c+=pow(max(mirror,vec3(0.)),vec3(3.))*.21;
      c*=1.-tile*.32;
      if(daylight>.5)c=vec3(.45,.44,.40)+mirror*.3;
      gl_FragColor=vec4(c,1.);
    }`)
  const floor = k.plane([0, 0, -.8], 42, 60, water)
  floor.rotation.x = -Math.PI / 2
  k.floor = floor

  k.tube([0, .19, altarZ], 2.04, .38, concrete, k.root, 64)
  k.tube([0, .43, altarZ], 1.79, .12, metal, k.root, 64)
  k.tube([0, .51, altarZ], 1.62, .08, concrete, k.root, 64)
  // A continuous Greek key is inlaid in the stone lip.
  const inlay = new T.InstancedMesh(k.geometry('box', () => new T.BoxGeometry()), metal, 32 * 5)
  const spin = new T.Matrix4(), segment = new T.Matrix4()
  const strokes = [
    [0, -.065, .28, .018], [.13, 0, .018, .15], [.025, .065, .21, .018],
    [-.07, .015, .018, .11], [.005, -.025, .15, .018],
  ] as const
  for (let i = 0; i < 32; i++) {
    spin.makeRotationY(i / 32 * Math.PI * 2)
    strokes.forEach(([u, v, w, h], j) => {
      segment.makeScale(w, .012, h).setPosition(u, .386, 1.91 + v)
      inlay.setMatrixAt(i * 5 + j, segment.premultiply(spin))
    })
  }
  inlay.position.z = altarZ
  k.root.add(inlay)
  const mirror = k.shader(common + rainRipples + `
    uniform sampler2D videoFace;
    uniform sampler2D refl;
    uniform vec2 resolution;
    uniform float hasVideo, dive, hand;
    void main() {
      vec2 q=(st-.5)*2.;
      float r=length(q);
      vec2 ripple=rainNormal(p.xz,time);
      float wave=sin(r*35.-time*2.5)*.045*dive;
      vec2 uv=clamp(st+ripple*.018+normalize(q+vec2(.0001))*wave,0.,1.);
      vec2 screen=gl_FragCoord.xy/resolution;
      vec3 reflected=texture2D(refl,clamp(vec2(screen.x,1.-screen.y)+ripple*.012,.001,.999)).rgb;
      float fres=pow(1.-abs(normalize(cameraPosition-p).y),2.);
      vec3 c=vec3(.035,.045,.055)+reflected*(.34+.48*fres);
      if(hasVideo>.5) {
        vec3 v=texture2D(videoFace,vec2(1.-uv.x,uv.y)).rgb;
        float face=1.-smoothstep(.64,.96,length(q*vec2(1.13,.91)));
        c=mix(c,v*.78,face*smoothstep(.10,.75,hand));
      } else {
        c+=vec3(.27,.29,.31)*pow(max(0.,sin(q.x*3.+q.y*4.+wave*12.)),12.);
      }
      c+=length(ripple)*.075+.12*pow(max(0.,sin(r*51.-time*2.)),12.)*dive;
      c*=1.-smoothstep(.86,1.,r)*.45;
      if(daylight>.5)c=mix(c,vec3(.65,.64,.60),.18);
      gl_FragColor=vec4(c,1.);
    }`, { videoFace: { value: k.shared.rock.value }, hasVideo: { value: 0 }, dive: { value: 0 }, hand: { value: 0 } })
  const disk = k.plane([0, .557, altarZ], 3.12, 3.12, mirror)
  k.reflectionSurface = disk
  disk.rotation.x = -Math.PI / 2
  // Clip the square plane to a circle with geometry, keeping its UVs.
  disk.geometry = k.geometry('lab-disk', () => new T.CircleGeometry(0.5, 80))
  const rim = k.mesh(k.geometry('lab-rim', () => new T.TorusGeometry(1.64, .037, 8, 80)),
    metal, [0, .57, altarZ], [1, 1, 1])
  rim.rotation.x = Math.PI / 2
  // A small sculptural hand approaches the rim as the gesture is held.
  const hand = altarHand(k)
  // Fine falling streaks use a single draw call and deterministic positions.
  const rainGeometry = k.geometry('lab-rain', () => {
    const positions: number[] = [], seeds: number[] = []
    for (let i = 0; i < 1400; i++) {
      const x = (random() - .5) * 39, z = 27 - random() * 56, seed = random()
      positions.push(x, 0, z, x, 1, z)
      seeds.push(seed, seed)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1))
    return g
  })
  const rainMaterial = k.shader(`
    varying float alpha;
    void main(){ gl_FragColor=vec4(.68,.73,.77,alpha); }
  `, {}, `
    uniform float time; attribute float seed; varying float alpha;
    void main() {
      vec3 q=position;
      float height=fract(seed*31.73-time*(.31+seed*.17))*12.;
      q.y=height+position.y*(.16+seed*.12);
      q.x+=position.y*.025;
      float distanceToEye=length(cameraPosition-q);
      alpha=.23*smoothstep(1.,4.,distanceToEye)*(1.-smoothstep(19.,30.,distanceToEye));
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }
  `)
  rainMaterial.transparent = true
  rainMaterial.depthWrite = false
  k.root.add(new T.LineSegments(rainGeometry, rainMaterial))
  k.glow([0, 2.2, altarZ - 2.5], 7, 9, .25, [.85, .80, .70])
  k.ticks.push(() => {
    mirror.uniforms.videoFace!.value = labMotion.videoTexture ?? k.shared.rock.value
    mirror.uniforms.hasVideo!.value = Number(!!labMotion.videoTexture)
    mirror.uniforms.dive!.value = labMotion.dive
    mirror.uniforms.hand!.value = labMotion.hand
    hand.visible = labMotion.hand > .015
    const angle = Math.atan2(labMotion.x, labMotion.z - altarZ)
    const approach = (1 - labMotion.hand) * .20
    hand.position.set(Math.sin(angle) * (1.65 + approach), .592 + approach * .45,
      altarZ + Math.cos(angle) * (1.65 + approach))
    hand.rotation.y = angle
    rainGeometry.setDrawRange(0, [700, 1600, 2800][k.quality]!)
  })
}

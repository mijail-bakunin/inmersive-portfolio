import * as T from 'three'
import { cellSize, labyrinthPlan } from '@/experience/labyrinthLayout'
import { type Kit } from '@/geometry/kit'
import { rng } from '@/lib/math'
import { common } from '@/shaders/environment'

const maxDrops = 4000
const floorWidth = 42
const floorDepth = 69
const farWall = 9
const pixelsPerMetre = 8
const width = floorWidth * pixelsPerMetre
const height = floorDepth * pixelsPerMetre

// Distance to the masonry, in centimetres. Probing this small field lets the
// puddles catch the silhouettes of the actual corridors without a second camera.
function wallDistances() {
  const field = new Uint8Array(width * height).fill(255)
  const block = (x: number, z: number, w: number, d: number) => {
    const i0 = Math.max(0, Math.floor((x + floorWidth / 2 - w / 2 - 2.55) * pixelsPerMetre))
    const i1 = Math.min(width, Math.ceil((x + floorWidth / 2 + w / 2 + 2.55) * pixelsPerMetre))
    const j0 = Math.max(0, Math.floor((z - farWall - d / 2 - 2.55) * pixelsPerMetre))
    const j1 = Math.min(height, Math.ceil((z - farWall + d / 2 + 2.55) * pixelsPerMetre))
    for (let j = j0; j < j1; j++) {
      const dz = Math.max(0, Math.abs((j + 0.5) / pixelsPerMetre + farWall - z) - d / 2)
      for (let i = i0; i < i1; i++) {
        const dx = Math.max(0, Math.abs((i + 0.5) / pixelsPerMetre - floorWidth / 2 - x) - w / 2)
        const index = i + j * width
        field[index] = Math.min(field[index]!, 100 * Math.sqrt(dx * dx + dz * dz))
      }
    }
  }
  labyrinthPlan.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '#') block((i - 6) * cellSize, 36 + (6 - j) * cellSize, cellSize, cellSize)
    }
  })
  block(0, 9.425, 16.8, 0.85)
  for (const side of [-1, 1]) {
    block(side * 6.15, 15.4, 3.5, 12.8)
    block(side * 2.65, 54.8, 0.56, 0.86)
    block(side * 4.15, 64, 1.1, 19.5)
  }
  return field
}

const wetStone =
  common +
  `
  uniform sampler2D masonry;
  uniform vec4 bounds;
  float gap(vec2 q){
    return texture2D(masonry,(q-bounds.xy)/bounds.zw).r*2.55;
  }
  void main(){
    vec2 q=p.xz;
    vec3 veins=texture2D(rock,q*.121).rgb;
    vec3 grit=texture2D(rock,q*vec2(.86,1.35)).rgb;
    float pore=(grit.g-.5)*.12-grit.b*.21;
    float water=smoothstep(.39,.56,mix(veins.r,grit.r,.26)+pore*.16);
    vec2 cell=abs(fract((q-vec2(0.,36.))/vec2(3.9,2.6))-.5)*vec2(3.9,2.6);
    float aa=min(.12,max(fwidth(q.x),fwidth(q.y)));
    float joint=(1.-smoothstep(.003,.009+aa*.45,min(cell.x,cell.y)))*.014/(.014+aa);

    float wall=gap(q);
    float footing=length(q-vec2(0.,15.));
    float hall=1.-smoothstep(18.9,22.5,q.y);
    float ao=(.42+.58*smoothstep(.01,1.24,wall))*(.29+.71*smoothstep(1.6,2.6,footing));
    float slot=smoothstep(.08,1.18,gap(q+vec2(-.85,1.55)));
    float light=.62+.47*slot+.16*veins.r;
    float albedo=clamp(.78+(veins.r-.52)*.53+(grit.r-.5)*.31+pore-.2*water,.18,1.2);
    vec3 stone=mix(vec3(.23,.247,.269),vec3(.125,.142,.158),hall);
    if(daylight>.5) stone=vec3(.64,.62,.58);
    vec3 col=stone*albedo*light;
    float slit=abs(mod(p.x*.88+p.z-36.-6.8+3.9,7.8)-3.9);
    float spill=(1.-smoothstep(.26,.96,slit))*.18+.065*exp(-slit);
    col+=vec3(.84,.92,1.)*albedo*spill*(1.-hall);

    // A few short steps along the reflected ray distinguish the open sky from
    // the adjacent wall. The fine grain only disturbs highlights, never edges.
    vec3 V=normalize(cameraPosition-p);
    vec2 slope=(grit.rg-.5)*mix(.125,.032,water)+vec2(veins.g-.5,pore)*.043;
    vec3 R=reflect(-V,normalize(vec3(slope.x,1.,slope.y)));
    float reach=wall;
    reach+=gap(q+R.xz*reach);
    reach+=gap(q+R.xz*reach);
    reach+=gap(q+R.xz*reach);
    float sky=smoothstep(1.6,7.5,reach+R.y*1.45);
    if(p.z>54.8 && R.z<-.06){
      vec2 gate=p.xy+R.xy*((54.8-p.z)/R.z);
      float pier=max(abs(abs(gate.x)-2.65)-.28,abs(gate.y-1.85)-1.85);
      float lintel=max(abs(gate.x)-2.93,abs(gate.y-3.65)-.28);
      sky*=.18+.82*smoothstep(-.12,.12,min(pier,lintel));
    }
    float fresnel=.17+.83*sq(1.-max(0.,V.y));
    float gloss=fresnel*(.14+.86*water);
    col+=mix(vec3(.49,.54,.57),vec3(.28,.30,.31),daylight)*gloss*sky*(1.-.46*hall);

    if(hall>.01 && R.z<-.04){
      float t=(9.98-p.z)/R.z;
      vec2 hit=p.xy+R.xy*t;
      float ring=abs(length(hit-vec2(0.,3.65))-2.1);
      float reflection=exp(-ring*17.)*.51;
      reflection+=exp(-abs(hit.x)*21.)*(1.-smoothstep(2.,2.2,abs(hit.y-3.65)));
      float along=clamp(dot(vec2(0.,15.)-q,R.xz)/max(.001,dot(R.xz,R.xz)),0.,max(0.,t));
      float occluded=(1.-smoothstep(1.62,1.84,length(q+R.xz*along-vec2(0.,15.))))
        *(1.-smoothstep(.9,1.12,R.y*along));
      col+=vec3(.73,.79,.84)*reflection*gloss*hall*(1.-occluded);
    }
    col*=ao*(1.-.61*joint);
    float fog=smoothstep(15.,43.,distance(cameraPosition,p));
    col=mix(col,mix(vec3(.12,.135,.15),vec3(.76,.74,.70),daylight),fog*.72);
    gl_FragColor=vec4(col,1.);
  }`

// Each drop, its spray and its two wavefronts share an impact point and clock.
// Change the landing point between cycles, never while a drop is falling.
const dropClock = `
  uniform float time;
  attribute vec4 impact;
  vec3 landing(float cycle){
    vec2 jitter=fract(vec2(.413,.735)*cycle+impact.w*vec2(103.,61.))-.5;
    return impact.xyz+vec3(jitter.x,0.,jitter.y)*.18;
  }
  float period(){ return 1.13+.54*fract(impact.w*41.63); }
`

const rainVertex =
  dropClock +
  `
  varying float alpha;
  void main(){
    float clock=time/period()+impact.w;
    float age=fract(clock)*period();
    float seed=fract(impact.w*15.37);
    vec3 pos;
    if(position.y==0.){
      pos=landing(floor(clock)+1.);
      float h=(1.-fract(clock))*10.2+position.x*(.073+.092*seed);
      pos+=h*vec3(.012+.008*seed,1.,-.006);
      alpha=(.19+.19*seed)*(1.-.84*position.x);
    }else{
      pos=landing(floor(clock));
      float life=.105+.078*fract(impact.w*63.57+position.y*.36);
      float u=age/life;
      if(u>=1.){
        gl_Position=vec4(2.,2.,2.,1.);
        alpha=0.;
        return;
      }
      float angle=impact.w*43.+position.y*1.46;
      float t=max(0.,u-position.x*.12);
      pos.xz+=vec2(sin(angle),cos(angle))*t*(.031+.044*seed);
      pos.y+=4.9*life*life*t*(1.-t);
      alpha=.68*(1.-smoothstep(.28,1.,u))*(1.-position.x*.65);
    }
    float dist=distance(pos,cameraPosition);
    alpha*=smoothstep(.35,1.45,dist)*(1.-smoothstep(7.,19.,dist));
    if(impact.y>.5) alpha*=.56;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  }`

const rippleVertex =
  dropClock +
  `
  varying vec2 radial;
  varying float radius, strength;
  void main(){
    float clock=time/period()+impact.w;
    vec3 pos=landing(floor(clock));
    float seed=fract(impact.w*15.37);
    float age=fract(clock)*period()/(.46+.23*seed);
    float extent=.076+.047*seed;
    radius=.007+extent*age*(1.57-.57*age);
    strength=(1.-smoothstep(.04,1.,age))*(1.-smoothstep(5.,10.,distance(cameraPosition,pos)));
    radial=position.xy*(extent+.022);
    pos.xz+=radial;
    gl_Position=strength>.001 ? projectionMatrix*modelViewMatrix*vec4(pos,1.) : vec4(2.,2.,2.,1.);
  }`

const rippleFragment = `
  varying vec2 radial;
  varying float radius, strength;
  void main(){
    float d=length(radial);
    float aa=fwidth(d);
    float w=.0026+.56*aa;
    float wave=1.-smoothstep(0.,w,abs(d-radius));
    wave+=.48*(1.-smoothstep(0.,w,abs(d-radius+.021)))*smoothstep(.022,.048,radius);
    float gleam=abs(dot(radial,vec2(.46,.89)))/max(d,.001);
    float alpha=strength*wave*(.063+.25*gleam*gleam)*.006/(.006+aa*.46);
    gl_FragColor=vec4(.72,.79,.84,alpha);
  }`

function dropPositions(field: Uint8Array) {
  const random = rng(713)
  const positions = new Float32Array(maxDrops * 4)
  let i = 0
  while (i < maxDrops) {
    const region = random()
    const x = (random() - 0.5) * (region < 0.18 ? 8.8 : region < 0.29 ? 7.2 : 33.8)
    const z =
      region < 0.18 ? 10 + random() * 9 : region < 0.29 ? 53 + random() * 21 : 19 + random() * 34
    const col = Math.floor((x + floorWidth / 2) * pixelsPerMetre)
    const row = Math.floor((z - farWall) * pixelsPerMetre)
    if (field[col + row * width]! < 20) continue
    const radius = Math.hypot(x, z - 15)
    if (radius > 1.17 && radius < 1.96) continue
    positions.set([x, radius <= 1.17 ? 1.084 : 0.004, z, random()], i++ * 4)
  }
  return new T.InstancedBufferAttribute(positions, 4)
}

export function labRain(k: Kit, parent = k.root) {
  const group = k.group([0, 0, 0], parent)
  const field = wallDistances()
  const texture = new T.DataTexture(field, width, height, T.RedFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  const wet = k.shader(wetStone, {
    masonry: { value: k.trackTexture(texture) },
    bounds: { value: new T.Vector4(-floorWidth / 2, farWall, floorWidth, floorDepth) },
  })
  const floor = k.plane([0, 0, farWall + floorDepth / 2], floorWidth, floorDepth, wet, group)
  floor.rotation.x = -Math.PI / 2

  const impact = dropPositions(field)
  const batch = (positions: number[]) => {
    const geometry = new T.InstancedBufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('impact', impact)
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 5, 42), 39)
    return geometry
  }
  // x selects the head/tail of a streak and y selects the two spray arcs.
  const drops = batch([0, 0, 0, 1, 0, 0, 0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0])
  const rain = k.shader(
    'varying float alpha; void main(){gl_FragColor=vec4(.68,.75,.81,alpha);}',
    {},
    rainVertex,
  )
  rain.transparent = true
  rain.depthWrite = false
  group.add(new T.LineSegments(drops, rain))

  const waves = batch([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0])
  waves.setIndex([0, 2, 1, 0, 3, 2])
  const ripples = k.shader(rippleFragment, {}, rippleVertex)
  ripples.transparent = true
  ripples.depthWrite = false
  group.add(new T.Mesh(waves, ripples))
  k.ticks.push(() => {
    drops.instanceCount = waves.instanceCount =
      k.quality === 0 ? 1550 : k.quality === 1 ? 2700 : maxDrops
  })
  return group
}

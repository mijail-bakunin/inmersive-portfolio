import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { labyrinthPlan, cellSize } from '@/experience/labyrinthLayout'
import { rng } from '@/lib/math'

export const cityLabOrigin: V = [-22, 0, -23.2]

// The same local coordinates and surface are used on both sides of the city gate.
export function labConcrete(k: Kit, origin: V = [0, 0, 0]) {
  return k.shader(
    common +
      `
    uniform vec3 origin;
    void main() {
      vec3 P=p-origin, eye=cameraPosition-origin;
      vec3 N=normalize(n), V=normalize(eye-P), an=abs(N);
      vec2 q=an.y>.7?P.xz:(an.x>.7?P.zy:P.xy);
      vec3 a=texture2D(rock,q*.19).rgb;
      vec3 b=texture2D(rock,q*vec2(.77,.34)).rgb;
      float grit=(a.r-.5)*.58+(b.r-.5)*.34+(a.g-.5)*.19;
      vec2 cell=abs(fract(q/vec2(3.9,2.6))-.5)*vec2(3.9,2.6);
      float aa=max(fwidth(q.x),fwidth(q.y));
      float joint=1.-smoothstep(.002,.009+aa*.55,min(cell.x,cell.y));
      float tie=1.-smoothstep(.018,.032+aa*.5,length(cell-vec2(1.65,1.03)));
      float drip=texture2D(rock,q*vec2(.27,.035)).r;
      float wet=(1.-smoothstep(.05,1.3,P.y))*.22+smoothstep(.57,.72,drip)*.19;
      float albedo=clamp(.78+grit-joint*.30-tie*.54-wet,.12,1.2);
      vec3 L=normalize(vec3(-3.,14.,-19.)-P);
      float direct=max(dot(N,L),0.);
      float pool=exp(-length((P-vec3(0.,3.,-24.))*vec3(.13,.08,.13)));
      float shaft=exp(-abs(P.x+1.7)*.36-abs(P.z-2.)*.20)
        +exp(-abs(P.x-5.)*.35-abs(P.z+10.)*.24);
      float bounce=.13+.13*max(N.y,0.)+.11*max(N.x,0.);
      float spec=pow(max(dot(normalize(L+V),N),0.),32.)*(.025+wet*.34);
      vec3 col=vec3(.89,.91,.93)*albedo*(bounce+direct*(.22+.79*pool+.53*shaft))+spec;
      // Broken skylight rakes across the formwork. The same world-space
      // pattern falls on the wet floor and continues through the city gate.
      float slit=abs(mod(P.x*.88+P.z+P.y*.36-6.8+3.9,7.8)-3.9);
      float slot=(1.-smoothstep(.29,.71,slit))*.46+.18*exp(-slit*1.55);
      float bounceLight=slot*(.84+.16*N.z)*(.38+.62*smoothstep(-.18,2.3,P.y));
      col+=vec3(.84,.92,1.)*albedo*bounceLight;
      float fog=smoothstep(17.,48.,length(eye-P))*.72;
      col=mix(col,vec3(.12,.135,.15),fog);
      if(daylight>.5) col=mix(vec3(.57,.55,.50)*albedo*(.72+.28*direct+bounceLight),vec3(.76,.74,.70),fog*.6);
      gl_FragColor=vec4(col,1.);
    }`,
    { origin: { value: { x: origin[0], y: origin[1], z: origin[2] } } },
  )
}

export function labApproach(k: Kit, material: ReturnType<typeof labConcrete>, parent = k.root) {
  const random = rng(8217)
  const walls: [V, V][] = [],
    caps: [V, V][] = []
  for (let row = 0; row < 13; row++)
    for (let col = 0; col < 13; col++) {
      if (labyrinthPlan[row]![col] !== '#') continue
      const x = (col - 6) * cellSize,
        z = (6 - row) * cellSize
      const height = 7.2 + (row > 3 ? 1.5 : 0) + Math.floor(random() * 3) * 0.45
      walls.push([
        [x, height / 2, z],
        [cellSize, height, cellSize],
      ])
      caps.push([
        [x, height + 0.045, z],
        [cellSize, 0.09, cellSize],
      ])
    }
  k.boxes(walls, material, parent)
  k.boxes(caps, k.surface(2, 0.55), parent)
  for (const x of [-2.65, 2.65]) k.box([x, 1.85, 18.8], [0.56, 3.7, 0.86], material, parent)
  k.box([0, 3.65, 18.8], [5.86, 0.56, 0.86], material, parent)
  for (const x of [-4.15, 4.15]) k.box([x, 3.1, 28], [1.1, 6.2, 19.5], material, parent)
}

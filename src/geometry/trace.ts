import * as T from 'three'
import { levels } from '@/config/quality'
import { rng } from '@/lib/math'
import { type Kit, type V } from './kit'

// Seeds live in one buffer. Their paths are evaluated in local space on the GPU.
// The same phase drives the wire sweep and the particles released along it.
export function trace(
  k: Kit,
  origin: V,
  mode: 'orbit' | 'coil' | 'threshold' | 'emulsion',
  parent: T.Object3D = k.root,
  uResponse = k.shared.proximity,
) {
  const rand = rng(791 + k.shared.room.value * 19 + origin[0] * 100)
  const geometry = new T.BufferGeometry()
  const seeds = Float32Array.from({ length: levels[2].dust * 3 }, () => rand())
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const material = k.shader(
    `
  varying float strength;
  void main(){
    float d=length(gl_PointCoord-.5);
    gl_FragColor=vec4(vec3(1.),strength*(1.-smoothstep(.07,.5,d)));
  }`,
    { uResponse },
    `
  varying float strength;
  uniform float phase,time,uResponse;
  uniform vec3 hit;
  uniform vec2 resolution;
  void main(){
    float drive=smoothstep(.02,.34,abs(phase));
    float t=time*.052+phase*1.32;
    vec3 s=position;
    vec3 p;
    float a=6.2831853*(s.x+t*.48);
    float u=fract(s.y+t);
    float life=sin(3.14159*u);
    #ifdef ORBIT
      float radius=1.015+s.z*s.z*(.27+.42*drive);
      float h=(u-.5)*1.48;
      p=vec3(cos(a),h,sin(a));
      p=normalize(p)*radius;
      float impulse=uResponse*(1.-smoothstep(.18,1.36,distance(p,hit)));
      p+=impulse*(p*.42+vec3(.18*sin(time+s.x*49.),.24*cos(time+s.x*31.),.28));
      p.y+=.16*drive*sin(a*4.+t);
      life+=impulse*.95;
      life*=.28+.72*pow(1.-abs(u-.53),7.);
    #endif
    #ifdef COIL
      float radius=1.11+.12*sin(a*3.+u*8.);
      a+=u*6.+time*.51;
      p=vec3(cos(a)*radius,(u-.5)*4.28,sin(a)*radius);
      p.xz*=1.+.26*s.z*s.z;
      life*=.42+.58*pow(sin(u*9.+a),2.);
    #endif
    #ifdef THRESHOLD
      p=vec3(sign(s.x-.5)*(2.55-abs(s.x-.5)*u*4.),s.z*7.+.31*sin(a),u*7.);
      life*=1.-u*.7;
    #endif
    #ifdef EMULSION
      p=vec3(2.08*sign(s.x-.5)+.72*(s.x-.5)*u,(s.z-.5)*3.6+.55*u,.08+u*.92);
      vec3 cloud=vec3(1.15*cos(a),1.09*sin(a),.47);
      cloud.xy*=1.+.83*u*s.z;
      cloud.z+=u*.68;
      p=mix(p,cloud,uResponse);
      life*=.29+uResponse*.59;
    #endif
    strength=(.37+drive*.62+.48*s.z+uResponse*.76)*life;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((.017+s.x*.027+uResponse*.021)*resolution.y/max(1.,-mv.z),1.,4.3);
  }`,
  )
  material.defines = { [mode.toUpperCase()]: 1 }
  material.transparent = true
  material.depthWrite = false
  material.blending = T.AdditiveBlending
  const particles = new T.Points(geometry, material)
  particles.frustumCulled = false
  particles.position.set(...origin)
  parent.add(particles)
  k.ticks.push(() =>
    geometry.setDrawRange(0, Math.floor(levels[k.quality].dust * (mode === 'emulsion' ? 0.65 : 1))),
  )
}

// Thin contour shells share their parent's transform, including its rotation.
export function contour(k: Kit, object: T.Mesh, geometry: T.BufferGeometry, gain: number) {
  const material = k.shader(
    `
    uniform float time,phase,gain,proximity;
    uniform vec3 hit;
    varying vec3 q;
    void main(){
      float movement=smoothstep(.01,.29,abs(phase));
      float band=abs(q.y+.21*q.x+.09*sin(time*.65)-phase*2.9);
      float sweep=1.-smoothstep(.02,.82,band);
      gl_FragColor=vec4(vec3(.969,.978,1.),gain*(.03+.42*movement+.49*sweep+proximity*(.49+1.18*exp(-length(q-hit)*2.))));
    }
  `,
    { gain: { value: gain } },
    `
    varying vec3 q;
    void main(){
      q=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,
  )
  material.wireframe = true
  material.transparent = true
  material.depthWrite = false
  material.blending = T.AdditiveBlending
  object.add(new T.Mesh(geometry, material))
}

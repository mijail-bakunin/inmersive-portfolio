import * as T from 'three'
import { type Kit } from '@/geometry/kit'
import { common } from '@/shaders/environment'
import { rimHeight } from '@/experience/labPath'

// A single turned stone profile, measured inward from the edge of the bowl.
// The upper ledge is flat where the visitor's hand comes to rest.
export function altarStone(k: Kit, parent: T.Group) {
  const lathe = (key: string, profile: [number, number][], material: T.Material) => {
    const geometry = k.geometry(
      key,
      () =>
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          144,
        ),
    )
    return k.mesh(geometry, material, [0, 0, 0], [1, 1, 1], parent)
  }
  const stone = k.shader(
    common +
      `
    void main(){
      vec3 v=p-vec3(0.,0.,15.), N=normalize(n), V=normalize(cameraPosition-p);
      float a=atan(v.x,v.z), radius=length(v.xz);
      vec2 q=mix(vec2(a*1.4,p.y),v.xz,smoothstep(.52,.95,N.y));
      vec3 grain=cloud(q*1.6), pits=texture2D(rock,q*10.).rgb;
      float flute=sin(56.*a);
      float drum=smoothstep(.19,.23,p.y)*(1.-smoothstep(.75,.80,p.y));
      N=normalize(N+vec3(N.z,0.,-N.x)*flute*.38*drum+(pits-.5)*.09);
      vec3 L=normalize(vec3(-.65,.87,.44));
      float key=max(dot(N,L),0.);
      float top=max(N.y,0.), fres=pow(1.-sat(dot(N,V)),3.);
      float occlusion=(.42+.58*smoothstep(.0,.22,p.y))*(1.-.66*smoothstep(.47,.83,p.y)*drum);
      float vein=smoothstep(.58,.69,cloud(q*vec2(1.,5.)+grain.g*.26).r);
      float stone=(.235+(grain.r-.5)*.42+(pits.r-.5)*.27+vein*.09)*occlusion;
      float wet=pow(max(dot(reflect(-V,N),normalize(vec3(.1,1.,-.95))),0.),22.);
      vec3 color=vec3(.91,.95,1.)*(stone*(.44+key*.78+top*.33)+fres*.10+wet*.15);
      color*=.52+.48*smoothstep(1.422,1.435,radius);
      if(daylight>.5)color=color*1.42+stone*.57;
      gl_FragColor=vec4(color,1.);
    }`,
  )
  lathe(
    'basalt',
    [
      [1.59, -0.012],
      [1.59, 0.109],
      [1.585, 0.122],
      [1.565, 0.135],
      [1.39, 0.135],
      [1.37, 0.145],
      [1.37, 0.18],
      [1.31, 0.18],
      [1.31, 0.21],
      [1.31, 0.78],
      [1.36, 0.815],
      [1.52, 0.85],
      [1.74, 0.85],
      [1.78, 0.87],
      [1.795, 0.9],
      [1.795, 1.06],
      [1.79, 1.08],
      [1.765, rimHeight],
      [1.74, rimHeight],
      [1.465, rimHeight],
      [1.444, rimHeight],
      [1.42, 1.082],
      [1.42, 0.83],
    ],
    stone,
  )
  const bronze = k.shader(
    common +
      `
    void main(){
      vec3 V=normalize(cameraPosition-p), N=normalize(n);
      vec2 q=p.xz-vec2(0.,15.);
      float a=atan(q.x,q.y);
      vec3 oxide=cloud(q*6.);
      float scratch=texture2D(rock,vec2(a*2.,(length(q)+p.y)*65.)).r;
      float edge=pow(1.-sat(dot(N,V)),3.);
      vec3 ray=reflect(-V,N);
      float light=pow(1.-abs(ray.x),16.)+.46*pow(abs(ray.z*.8-ray.x*.6),8.);
      vec3 alloy=mix(vec3(.73,.45,.21),vec3(.19,.29,.27),smoothstep(.55,.71,oxide.g));
      vec3 color=alloy*(.42+.15*daylight+.64*edge+.64*light+.37*(scratch-.5));
      gl_FragColor=vec4(color+vec3(.32,.25,.15)*light,1.);
    }`,
  )
  lathe(
    'bronze-lip',
    [
      [1.79, 1.04],
      [1.804, 1.049],
      [1.804, 1.08],
      [1.79, 1.098],
      [1.78, 1.101],
      [1.738, 1.101],
      [1.733, 1.099],
    ],
    bronze,
  )
  lathe(
    'bronze-inset',
    [
      [1.485, 1.099],
      [1.48, 1.101],
      [1.433, 1.101],
      [1.416, 1.087],
      [1.416, 1.047],
    ],
    bronze,
  )
  lathe(
    'bronze-line',
    [
      [1.795, 0.907],
      [1.799, 0.908],
      [1.799, 0.921],
      [1.795, 0.922],
    ],
    bronze,
  )
  const shade = k.shader(
    common +
      `
    void main(){
      float a=1.-smoothstep(1.48,2.36,length(p.xz-vec2(0.,15.)));
      gl_FragColor=vec4(.009,.012,.014,.87*a*a);
    }`,
  )
  shade.transparent = true
  shade.depthWrite = false
  k.plane([0, 0.012, 0], 4.8, 4.8, shade, parent).rotation.x = -Math.PI / 2
}

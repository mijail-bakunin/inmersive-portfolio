import * as T from 'three'
import type { Kit } from '@/geometry/kit'
import { visitorGeometry } from '@/geometry/visitor'
import { common } from '@/shaders/environment'

export { altarHand, altarForearm } from './AltarReach'

const portraitVertex = `
  attribute vec3 pigment,opening;
  varying vec3 p,n,skin,eye;
  varying vec2 st;
  void main() {
    vec4 world = modelMatrix*vec4(position,1.);
    p = world.xyz;
    n = normalize(mat3(modelMatrix)*normal);
    skin = pigment;
    eye = opening;
    st = uv;
    gl_Position = projectionMatrix*viewMatrix*world;
  }`

const portraitFragment = common + `
  varying vec3 skin,eye;
  vec3 gaze(vec3 face) {
    float u = eye.x;
    if(abs(u)>1.09 || eye.y < -3. || eye.z < -2.) return face;
    // Move the upper lid over the cornea, keeping the lower waterline fixed.
    float blink = exp(-sq((mod(time+1.7,5.9)-4.)/.094));
    float top = eye.y - blink*(eye.y+eye.z+1.);
    float edge = min(min(top,eye.z),15.*(1.-abs(u)));
    float side = sign(st.x);
    vec2 q = vec2(side*14.9*u+.6*side-.51*sin(time*1.78),st.y-2.65-.38*side-.24*cos(time*1.32));
    float r = length(q);
    float strands = .5+.5*cos(atan(q.y,q.x)*32.+r*.36+3.*sin(atan(q.y,q.x)*13.));
    float shadow = .38+.62*smoothstep(0.,3.8,top);
    vec3 white = vec3(.69,.68,.63)*(.51+.39*sat(1.-sq(u)))*shadow;
    vec3 iris = vec3(.36,.395,.38)*(.43+.24*strands+.32*sat(-q.y*.22));
    iris *= (1.-.8*smoothstep(4.6,5.8,r))*shadow;
    iris = mix(vec3(.019,.018,.017),iris,smoothstep(2.45,3.15,r));
    vec3 color = mix(iris,white,smoothstep(5.54,6.18,r));
    color *= 1.-.56*pow(abs(u),3.);
    // A broken catchlight echoes the vertical slit above the water.
    color += vec3(.93,.97,1.)*(exp(-sq((q.x+1.68)/.75)-sq((q.y-1.25)/1.52))+
      .62*exp(-sq((q.x-2.6)/.67)-sq((q.y+.22)/.57)));
    face *= 1.-.89*exp(-sq((top+.35)/1.08))*sat(7.*(1.08-abs(u)));
    face += .12*exp(-sq((eye.z+.83)/.56))*sat(1.-sq(u));
    return mix(face,color,smoothstep(-.52,.48,edge));
  }
  void main(){
    vec3 pores = texture2D(rock,st*.0023+.35).rgb-.5;
    vec3 grain = texture2D(rock,st*.0061+.17).rgb-.5;
    vec3 N = normalize(n+vec3(pores.g,grain.g,pores.b+.33)*.102);
    vec3 V = normalize(cameraPosition-p);
    vec3 L = normalize(vec3(-.83,.54,.51));
    float key = sat((dot(N,L)+.095)/1.095);
    float mask = 1.-.6*smoothstep(-5.,26.,st.x);
    float rim = pow(sat(dot(N,normalize(vec3(.93,.29,-.25)))),3.);
    float spec = pow(sat(dot(N,normalize(L+V))),25.);
    float pigment = skin.x*(1.+.19*pores.r+.18*grain.r+.082*pores.g);
    vec3 face = vec3(.8,.591,.471)*pigment*(.087+mask*key*1.13);
    face += vec3(.85,.88,.93)*skin.x*(.16*spec*skin.z*mask+.27*rim);
    float hair = smoothstep(.05,.88,skin.y+.46*grain.g*skin.y);
    float fiber = .5+.5*sin(st.x*3.8-st.y*1.46+1.5*sin(st.y*.21)+pores.g*4.);
    vec3 roots = vec3(.032,.027,.024)*(.5+.98*key+fiber)+(.04+.15*fiber)*(rim+spec);
    face = mix(face,roots,hair);
    if(daylight>.5) face *= 1.17;
    gl_FragColor = vec4(gaze(face),1.);
  }`

export function altarVisitor(k: Kit) {
  const body = k.group([0, 0, 0])
  const material = k.material('altar-visitor', () => k.shader(portraitFragment, {}, portraitVertex))
  k.mesh(k.geometry('altar-visitor', visitorGeometry), material, [0, 0, 0], [.002, .002, .002], body)
  return { body }
}

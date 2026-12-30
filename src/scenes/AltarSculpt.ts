import type { Kit } from '@/geometry/kit'
import { visitorGeometry } from '@/geometry/visitor'
import { common } from '@/shaders/environment'

export { altarHand, altarForearm } from './AltarReach'

const portraitVertex = `
  uniform float time;
  attribute vec3 pigment,opening;
  varying vec3 p,n,skin,eye;
  varying vec2 st;
  void main() {
    // Small breathing motion above the neck. Keep the shoulder line anchored.
    float weight = smoothstep(-137., -62., position.y);
    float turn = (.017*sin(time*.67)+.008*cos(time*1.32))*weight;
    mat2 yaw = mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
    vec3 pos = position, norm = normal;
    pos.xz = yaw*pos.xz;
    norm.xz = yaw*norm.xz;
    pos.y += 1.05*weight*sin(time*1.32);
    vec4 world = modelMatrix*vec4(pos,1.);
    p = world.xyz;
    n = normalize(mat3(modelMatrix)*norm);
    skin = pigment;
    eye = opening;
    st = uv;
    gl_Position = projectionMatrix*viewMatrix*world;
  }`

const portraitFragment =
  common +
  `
  varying vec3 skin,eye;
  vec3 gaze(vec3 face) {
    float u = eye.x;
    if(abs(u)>1.09 || eye.y < -3. || eye.z < -2.) return face;
    // Move the upper lid over the cornea, keeping the lower waterline fixed.
    float blink = exp(-sq((mod(time+1.7,5.9)-4.)/.094));
    float top = eye.y - (blink+.095)*(eye.y+eye.z+1.);
    float edge = min(min(top,eye.z),15.*(1.-abs(u)));
    float side = sign(st.x);
    vec2 q = vec2(side*14.9*u+.6*side-.51*sin(time*1.78),st.y-2.65-.38*side-.24*cos(time*1.32));
    float r = length(q);
    float strands = .5+.5*cos(atan(q.y,q.x)*32.+r*.36+3.*sin(atan(q.y,q.x)*13.));
    float shadow = (.27+.73*smoothstep(0.,4.8,top))*(.64+.36*smoothstep(0.,2.6,eye.z));
    shadow *= .68+.32*smoothstep(-1.,.65,-side*u);
    vec3 white = vec3(.64,.59,.56)*(.39+.48*sat(1.-sq(u)))*shadow;
    white *= 1.-.46*smoothstep(.45,.91,abs(u));
    vec3 iris = vec3(.36,.395,.38)*(.43+.24*strands+.32*sat(-q.y*.22));
    iris *= (1.-.8*smoothstep(4.6,5.8,r))*shadow;
    iris = mix(vec3(.019,.018,.017),iris,smoothstep(2.45,3.15,r));
    vec3 color = mix(iris,white,smoothstep(5.54,6.18,r));
    color *= 1.-.56*pow(abs(u),3.);
    // A broken catchlight echoes the vertical slit above the water.
    color += vec3(.93,.97,1.)*(exp(-sq((q.x+1.84)/.94)-sq((q.y-1.05)/1.49))+
      .41*exp(-sq((q.x-2.6)/.84)-sq((q.y+.22)/.68)));
    float lashes = sat(6.*(1.08-abs(u)));
    face *= 1.-.91*exp(-sq((top+.42)/1.17))*lashes;
    face += .12*exp(-sq((eye.z+.54)/.52))*sat(1.-sq(u))*(1.-blink);
    color += .15*exp(-sq((eye.z-.42)/.42))*sat(1.-sq(u));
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
    float y=st.y, x=abs(st.x);
    // A strip of light from the split ring falls across the eyes and cheek.
    float stripe = exp(-sq((y-3.-.14*st.x)/33.));
    mask *= .44+.56*stripe;
    float rim = pow(sat(dot(N,normalize(vec3(.93,.29,-.25)))),3.);
    float spec = pow(sat(dot(N,normalize(L+V))),25.);
    float pigment = skin.x*(1.+.19*pores.r+.18*grain.r+.12*pores.g);
    float beard = smoothstep(35.,68.,-y+max(x-32.,0.)*.84);
    pigment *= 1.-beard*(.22+.24*pores.g);
    float crease = y+10.4-.009*sq(x-30.)+pores.g;
    pigment *= 1.-.34*exp(-sq(crease/1.1)-sq((x-31.)/12.));
    vec3 face = vec3(.74,.608,.547)*pigment*(.11+mask*key*1.06);
    face += vec3(.85,.88,.93)*skin.x*(.14*spec*skin.z*mask+.19*rim);
    // Uneven hairline and individual tapered strokes soften the brow arch.
    float brow = smoothstep(-.5,1.,y)*smoothstep(2.,16.,60.-x)*(1.-smoothstep(22.,31.,y));
    float strand = .5+.5*sin(x*2.5-y*(1.1+.035*x)+3.4*pores.g+6.*grain.g);
    float hair = smoothstep(.03,.84,skin.y+.52*grain.g*skin.y);
    hair *= 1.-brow*(.14+.29*strand);
    float hairline = y-56.+.11*st.x-4.*sin(st.x*.097)+1.9*pores.g;
    hair = max(hair,smoothstep(-9.,11.,hairline));
    float sweep = st.x*.7-y*.31+.28*y*sin(st.x*.023);
    float locks = sin(sweep*.89+2.*pores.r)+.5*sin(sweep*1.76);
    float fiber = .45+.2*locks+.29*pores.g+.31*grain.g;
    vec3 roots = vec3(.032,.030,.028)*(.45+.68*key+fiber)+(.04+.11*fiber)*(rim+spec);
    face = mix(face,roots,hair);
    if(daylight>.5) face *= 1.17;
    gl_FragColor = vec4(gaze(face),1.);
  }`

export function altarVisitor(k: Kit) {
  const body = k.group([0, 0, 0])
  const material = k.material('altar-visitor', () => k.shader(portraitFragment, {}, portraitVertex))
  k.mesh(k.geometry('altar-visitor', visitorGeometry), material, [0, 0, 0], [0.002, 0.002, 0.002], body)
  return { body }
}

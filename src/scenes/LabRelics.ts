import * as T from 'three'
import { type Kit } from '@/geometry/kit'
import { bullRelief } from '@/geometry/bullRelief'
import { common } from '@/shaders/environment'

// The shaft in the aperture grazes the inward side of each casting.
// Strata's monochrome print keeps the value contrast between metal and oxide.
const bronze =
  common +
  `
  void main(){
    vec3 V=normalize(cameraPosition-p);
    vec2 q=p.xy+p.z*vec2(.38,-.25);
    vec3 patina=texture2D(rock,q*.74).rgb;
    vec3 oxideMap=texture2D(rock,q*3.12).rgb;
    vec3 pores=texture2D(rock,q*vec2(1.4,1.85)).rgb;
    float eye=sat(-st.y), horn=sat(st.y);
    float oxide=smoothstep(.31,.68,patina.r+.42*(oxideMap.r-.5));
    float grain=.25*(oxideMap.r-.5)+.31*(pores.g-.5)-.22*pores.b;
    vec3 bump=vec3(oxideMap.r,pores.r,pores.g)-.5;
    vec3 N=normalize(n+bump*mix(.22,.1,horn)*(1.-eye));
    vec3 R=reflect(-V,N);
    float side=sign(p.x);
    vec3 L=normalize(vec3(-side*.87,1.03,.54));
    vec3 back=normalize(vec3(side*.82,.52,-.19));
    float sky=sat(dot(N,L));
    float edge=sat(1.-dot(N,V));
    float bounce=sat(-N.y);
    float rim=pow(sat(dot(N,back)),4.);
    float polish=sat(.23+.56*horn+.23*sky-.3*oxide+eye);
    float glint=pow(sat(dot(N,normalize(L+V))),mix(21.,65.,polish));
    float strip=pow(sat(-R.x*side),15.)*smoothstep(-.22,.34,R.z);
    float gleam=pow(sat(R.y),8.);
    vec3 metal=mix(vec3(.58,.40,.225),vec3(.255,.274,.24),oxide*.82);
    metal*=1.+grain+.19*horn;
    vec3 col=metal*(.134+.68*sky+.11*bounce+.2*N.y*N.y);
    col+=vec3(.81,.725,.56)*(.52*glint+.36*strip+.21*gleam)*(.65+.5*polish);
    col+=vec3(.69,.74,.77)*(.43*rim+.24*edge*edge*(.48+sky));
    col+=vec3(.38,.33,.27)*horn*(.24+.57*edge*edge);
    float catchlight=pow(sat(dot(N,normalize(V+vec3(-side*.65,.7,.55)))),44.);
    col=mix(col,vec3(.028+.58*catchlight+.82*sat(-st.y-1.)),eye);
    col*=st.x*(.42+.58*smoothstep(9.94,10.42,p.z));
    if(daylight>.5) col=col*1.24+vec3(.076*st.x);
    gl_FragColor=vec4(col,1.);
  }`

// Soft contact on the existing concrete leaves its panel joints visible.
const contact =
  common +
  `
  void main(){
    vec2 q=st*2.-1.;
    float neck=length(q*vec2(1.84,1.12));
    float brow=length((q-vec2(0.,.28))*vec2(1.27,2.85));
    float shade=.87*(1.-smoothstep(.47,1.,neck))+.36*(1.-smoothstep(.15,1.,brow));
    gl_FragColor=vec4(.005,.006,.007,min(shade,.94));
  }`

export function labRelics(k: Kit, parent = k.root) {
  const relief = new T.InstancedMesh(
    k.geometry('lab-bull', bullRelief),
    k.material('lab-bronze', () => k.shader(bronze)),
    2,
  )
  const shadow = k.material('lab-bull-contact', () => {
    const m = k.shader(contact)
    m.depthWrite = false
    m.transparent = true
    return m
  })
  const pose = new T.Matrix4()
  for (const [i, side] of [-1, 1].entries()) {
    const x = 4.25 * side
    pose.makeRotationFromEuler(new T.Euler(0.091, -0.238 * side, 0, 'YXZ'))
    relief.setMatrixAt(i, pose.setPosition(x, 3.6, 10.025))
    k.plane([x, 3.38, 9.86], 3.43, 3.67, shadow, parent)
  }
  parent.add(relief)
}

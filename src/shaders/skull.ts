export const tissueStages = `
float stageHash(vec2 p){return fract(sin(dot(p,vec2(13.11,73.983)))*43758.5453);}
float tissueEdge(vec2 uv){return .21+.66*stageHash(floor(uv*vec2(156.,232.)));}
float marbleProgress(float amount){return smoothstep(.015,.34,amount)*1.05;}
float tissueProgress(float amount){return smoothstep(.46,.74,amount)*1.05;}
float boneDecay(float amount){return smoothstep(.82,1.,amount);}
float boneThreshold(vec3 p){
  vec3 cell=floor(p*91.);
  float fine=fract(sin(dot(cell,vec3(17.17,63.71,113.53)))*43758.5453);
  float broad=.5+.5*sin(p.x*24.+sin(p.y*19.))*sin(p.y*29.-p.z*13.);
  return .08+.73*fine+.15*broad;
}
vec2 skullPortraitUv(vec3 p){return vec2(p.x/3.02+.5,p.y/4.53+.5);}
`

export const skullVertex = `
uniform float amount;
varying vec3 bonePosition,boneNormal,boneWorld;
void main(){
  bonePosition=position;
  boneNormal=normalize(mat3(modelMatrix)*normal);
  vec4 world=modelMatrix*vec4(position,1.);
  boneWorld=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`

export const skullFragment = `
uniform sampler2D rock;
uniform float amount,daylight;
varying vec3 bonePosition,boneNormal,boneWorld;
${tissueStages}
float boneNoise(vec3 p){
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 h=vec4(0.,1.,57.,58.);
  float n=dot(i,vec3(1.,57.,113.));
  vec4 a=fract(sin(n+h)*43758.5453);
  vec4 b=fract(sin(n+h+113.)*43758.5453);
  vec2 c=mix(a.xz,a.yw,f.x), d=mix(b.xz,b.yw,f.x);
  return mix(mix(c.x,c.y,f.y),mix(d.x,d.y,f.y),f.z);
}
void main(){
  vec3 p=bonePosition;
  float reveal=tissueProgress(amount);
  if(reveal<tissueEdge(skullPortraitUv(p)) || boneDecay(amount)>boneThreshold(p)) discard;
  vec3 N=normalize(boneNormal);
  vec3 localN=normalize(cross(dFdx(p),dFdy(p)));
  vec3 weight=pow(abs(localN),vec3(4.));
  weight/=max(.001,weight.x+weight.y+weight.z);
  vec3 grain=texture2D(rock,p.yz*2.1).rgb*weight.x
    +texture2D(rock,p.xz*2.1).rgb*weight.y+texture2D(rock,p.xy*2.1).rgb*weight.z;
  vec3 fine=texture2D(rock,p.xy*13.7+p.z*.7).rgb;
  float pores=smoothstep(.56,.76,fine.g)*smoothstep(.47,.65,grain.r);
  float grit=(grain.r-.5)*.23+(grain.g-.5)*.17+(fine.r-.5)*.13;
  float mottling=boneNoise(p*6.3);
  float pits=smoothstep(.69,.89,boneNoise(p*109.));
  // Interlocking sutures across the cranial vault.
  float sagittal=abs(p.x-.10+.018*sin(p.z*55.)+.009*sin(p.z*119.));
  float coronal=abs(p.z+.38+.023*sin(p.x*48.)+.008*sin(p.x*107.));
  float suture=max((1.-smoothstep(.004,.014,sagittal))*smoothstep(.55,.8,p.y),
    (1.-smoothstep(.004,.014,coronal))*smoothstep(.48,.77,p.y));
  float height=grain.g*.32+fine.r*.13-pits*.34-suture*.12;
  float tooth=smoothstep(.79,.87,-p.y)*(1.-smoothstep(1.20,1.28,-p.y))*smoothstep(.10,.30,p.z);
  vec3 bone=mix(vec3(.54,.43,.29),vec3(.77,.69,.51),tooth*.75);
  bone*=mix(vec3(.84,.79,.71),vec3(1.08,1.06,1.02),mottling);
  bone*=1.+grit-pores*.38-pits*.20-suture*.36;
  vec3 dx=dFdx(boneWorld), dy=dFdy(boneWorld);
  vec3 r1=cross(dy,N), r2=cross(N,dx);
  float determinant=dot(dx,r1);
  vec3 slope=sign(determinant)*(dFdx(height)*r1+dFdy(height)*r2);
  N=normalize(abs(determinant)*N-slope*.012);
  vec3 L=normalize(vec3(-.46,.74,.64));
  vec3 V=normalize(cameraPosition-boneWorld);
  float diffuse=max(0.,dot(N,L));
  float fill=max(0.,dot(N,normalize(vec3(.7,.15,.6))));
  float spec=pow(max(0.,dot(N,normalize(L+V))),mix(18.,34.,tooth));
  float orbit=min(length((p.xy-vec2(-.43,.105))/vec2(.38,.30)),
                  length((p.xy-vec2(.52,.225))/vec2(.39,.30)));
  float nasal=length((p.xy-vec2(.055,-.49))/vec2(.20,.26));
  float recess=max(1.-smoothstep(.80,1.20,orbit),1.-smoothstep(.8,1.2,nasal))
    *(1.-smoothstep(.10,.43,p.z));
  float light=.15+diffuse*.83+fill*.18;
  vec3 color=bone*light*(1.-recess*.73)+vec3(1.,.87,.65)*spec*.075;
  color*=mix(1.,1.14,daylight);
  gl_FragColor=vec4(color,1.);
}`

export const skullDustVertex = `
uniform float amount,time;
uniform vec2 resolution;
attribute vec3 seed;
varying float opacity,shade;
${tissueStages}
void main(){
  vec3 p=position;
  float reveal=tissueProgress(amount);
  float decay=boneDecay(amount);
  float threshold=boneThreshold(p);
  float life=smoothstep(threshold-.11,threshold+.09,decay);
  float emerging=step(tissueEdge(skullPortraitUv(p)),reveal);
  opacity=emerging*life*(1.-smoothstep(.94,1.,amount));
  shade=seed.z;
  p+=normal*life*(.04+decay*.42);
  p+=life*decay*vec3((seed.x-.46)*3.2,(seed.y-.56)*2.3,(seed.z-.5)*1.6);
  p.x+=life*decay*.16*sin(time*1.1+seed.y*31.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp((.013+seed.x*.020)*resolution.y/max(1.,-mv.z),1.2,4.);
}`
export const skullDustFragment = `
varying float opacity,shade;
void main(){
  float grain=1.-smoothstep(.10,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(mix(vec3(.32,.24,.15),vec3(.82,.74,.57),shade),grain*opacity*.82);
}`

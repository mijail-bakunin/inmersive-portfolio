import { common } from './environment'
// The selected mesh unrolls from its camera-space position into the near film plane.
// Interpolating homogeneous coordinates keeps the final corners pinned on resize.
export const panelVertex = `
uniform float spread,hover,phase,project;
varying vec2 st;
void main(){
  st=uv;
  vec2 xy=uv-.5;
  float wave=4.*spread*(1.-spread);
  vec3 v=position;
  v.z+=(.25-xy.x*xy.x)*(.48+hover*.72+wave*2.3);
  v.z-=xy.y*xy.y*abs(phase)*2.8;
  vec4 start=projectionMatrix*modelViewMatrix*vec4(v,1.);
  float delay=xy.y*.26+xy.x*.11;
  float s=clamp(spread+delay*wave,0.,1.);
  vec4 end=vec4(xy*2.016,0.,1.);
  vec4 clip=mix(start/start.w,end,s);
  clip.xy*=1.+wave*.23*(.3-dot(xy,xy));
  // Keep the approaching print in front of its neighbours during the roll.
  clip.z-=wave*.12+.021*smoothstep(.20,.38,(project-1.)*phase)*(1.-spread);
  gl_Position=clip;
}`

export const artFragment =
  common +
  `
uniform float project,previous,hover,fade,spread,slide;
uniform vec2 resolution,pointer;
uniform vec3 hit;
uniform float proximity,interactive;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float threads(float d, float freq){
 float pitch=abs(fract(d*freq+.5)-.5);
 return 1.-smoothstep(.006,.088,pitch);
}
void main(){
 float roll=slide*(1.-slide)*4.;
 float join=st.y-slide+.21*roll*(pow(abs(st.x-.5),2.)-.074);
 float work=join>0.?previous:project;
 vec2 page=vec2(st.x,fract(join));
 float aspect=resolution.x/resolution.y;
 float phone=1.-smoothstep(.84,1.12,aspect);
 vec2 center=mix(vec2(.685,.52),vec2(.5,.716),phone);
 vec2 scale=vec2(max(1.,aspect),max(1.,1./aspect));
 vec2 uv=mix((page-.5)*vec2(2.2,2.),(page-center)*scale*(2.05+.34*phone),spread);
 uv+=pointer*.046*hover;
 uv*=1.+.34*roll*dot(page-.5,page-.5);
 float t=time*.18+spread*.71;
 float d=length(uv);
 float color=.033+.031*texture2D(rock,st*.48).r;
 if(work<.5){
   // A print made of 36 sections of a single turning superellipse.
   for(int i=0;i<36;i++){
     float f=float(i)/35.;
     vec2 s=rot(f*1.85+t)*((uv-vec2(.43,.43)*(f-.5))*(1.+.33*f));
     float edge=pow(pow(abs(s.x),5.)+pow(abs(s.y),5.),.2);
     float band=1.-smoothstep(.0,.009,abs(edge-.557));
     float highlight=.51+.49*cos(4.*atan(s.y,s.x)+f*4.+t);
     color=mix(color,.19+.72*highlight,band*.94+.037*(1.-step(.557,edge)));
   }
   color+=.12*exp(-d*1.88);
 }else if(work<1.5){
   vec3 normal=vec3(uv,sqrt(max(.0,.36-d*d)))/.6;
   vec2 sph=vec2(atan(normal.z,normal.x)*.24,asin(clamp(normal.y,-1.,1.))*.4);
   float n=cloud(sph+vec2(t*.15,0.)).r;
   float terrain=cloud(sph*2.1+.24*n+vec2(t*.2,0.)).r;
   float distribution=smoothstep(.285,.695,terrain+.23*uv.x);
   color+=(.42+hover*.19)*exp(-6.*abs(d-.6));
   if(d<.6)color=.045+distribution*(.36+distribution*.58+uv.x*.62)+.46*pow(d/.6,9.)+threads(terrain,9.)*.17;
   color+=exp(-210.*abs(uv.y+uv.x*.083+.13))*.66;
 }else{
   for(int i=0;i<44;i++){
     float f=float(i)/44.;
     float y=sin(uv.x*3.2+f*3.+t)*.31+.21*cos(uv.x*4.-f*3.1+t)+(f-.5)*1.23;
     color+=(.35+.39*f)*exp(-192.*abs(uv.y-y));
   }
   color+=.11*exp(-d*1.65);
 }
 vec2 lattice=abs(fract(page*vec2(42.,37.))-.5);
 float wire=1.-smoothstep(.004,.064,min(lattice.x,lattice.y));
 vec2 aim=mix(hit.xy*vec2(2.2,2.),(pointer*.5+.5-center)*scale*(2.05+.34*phone),spread);
 float response=hover*mix(proximity,interactive,spread);
 float radius=distance(uv,aim);
 float pulse=response*(1.-smoothstep(.05,.89,radius));
 if(work>.5 && work<1.5 && d<.6){
   vec3 globe=vec3(uv,sqrt(max(0.,.36-dot(uv,uv))))/.6;
   vec2 atlas=vec2(atan(globe.x,globe.z),asin(clamp(globe.y,-1.,1.)))*vec2(6.6,6.);
   vec2 mesh=abs(fract(atlas)-.5)/max(fwidth(atlas),vec2(.0001));
   wire=1.-smoothstep(.0,1.12,min(mesh.x,mesh.y));
 }
 color=mix(color,.11+.9*wire,pulse*.88);
 color+=.36*wire*(hover*(1.-spread)+roll)*exp(-abs(st.y-.5)*3.);
 vec2 grid=uv*44.;
 vec2 cell=floor(grid);
 vec2 seed=texture2D(rock,cell*.047).rg;
 vec2 dotPos=fract(grid)-.5-.36*sin(seed*37.+time);
 float sparkle=1.-smoothstep(.025,.17,length(dotPos));
 color+=pulse*step(.47,seed.y)*sparkle;
 color+=.25*exp(-abs(radius-.38)*32.)*response;
 color+=.6*roll*exp(-abs(join)*42.);
 color+=(texture2D(rock,st*1.5).g-.5)*.092;
 color+=.34*step(.497,max(abs(st.x-.5),abs(st.y-.5)))*(1.-spread);
 color=color*(1.+hover*.24)*fade;
 if(daylight>.5)color=.957-.89*color;
 gl_FragColor=vec4(vec3(color),1.);
}`

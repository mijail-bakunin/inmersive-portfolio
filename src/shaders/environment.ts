export const worldVertex = `
varying vec3 p,n;varying vec2 st;
void main(){
 vec4 pos=vec4(position,1.);vec3 nn=normal;
 #ifdef USE_INSTANCING
 pos=instanceMatrix*pos; nn=mat3(instanceMatrix)*normal;
 #endif
 vec4 w=modelMatrix*pos;p=w.xyz;n=normalize(mat3(modelMatrix)*nn);st=uv;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
export const common = `
uniform sampler2D rock;uniform float time,room,daylight;
varying vec3 p,n;varying vec2 st;
const vec3 fire=vec3(1.,.29,.072);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 cloud(vec2 uv){
 vec3 a=texture2D(rock,uv).rgb;
 return a*.65+texture2D(rock,uv*2.7).rgb*.35;
}
`
export const surfaceFragment =
  common +
  `
uniform float kind,brightness;
uniform vec3 lamp;
void main(){
 vec3 N=normalize(n),V=normalize(cameraPosition-p);
 vec3 an=abs(N);
 vec2 q=an.y>.62?p.xz:(an.x>.71?p.zy:p.xy);
 vec3 a=texture2D(rock,q*.19).rgb;
 vec3 b=texture2D(rock,q*vec2(.97,.34)).rgb;
 vec3 d=texture2D(rock,q*.037).rgb;
 float grit=(a.g-.5)*.44+(b.g-.5)*.32+(b.r-.5)*.51+(a.r-.5)*.65+(d.r-.5)*.63;
 vec2 tile=vec2(2.65,1.4);
 vec2 cut=abs(fract((q+.002*grit)/tile+.01)-.5)*tile;
 vec2 holes=abs(cut-vec2(.22,.17));
 float seam=1.-smoothstep(.002,.006+fwidth(q.x)*.45,min(cut.x,cut.y));
 float pit=1.-smoothstep(.012,.022+fwidth(q.x)*.26,length(holes));
 float cement=clamp(.84+grit-.75*a.b-.23*seam-.62*pit,.08,1.65);
 vec3 L=normalize(vec3(4.4,11.,-6.)-p);
 float sky=.4+.6*sat(.25+N.y+N.x*.5-N.z*.2);
 float ambient=.10+.31*sky+.2*max(dot(N,L),0.);
 float ao=.53+.47*smoothstep(0.,2.8,p.y);
 vec3 tint=vec3(.92,.92,.94);
 vec3 col=cement*tint*ambient*ao;
 vec3 toLamp=lamp-p;toLamp.y=clamp(toLamp.y,-2.,2.);
 float distanceLight=length(toLamp);
 float diffuse=.16+.84*max(0.,dot(N,normalize(toLamp)));
 if(kind==1.||kind==2.){
    float steel=step(1.5,kind);
    float rim=pow(1.-max(0.,dot(N,V)),3.);
    vec3 norm=normalize(N+vec3(a.g-.5,grit,b.r-.5)*mix(.14,.027,steel));
    vec3 R=reflect(-V,norm);
    float tube=pow(abs(R.y),18.)*.64+pow(abs(R.x),24.)*.27;
    float spot=pow(max(dot(norm,normalize(vec3(.63,.8,.02))),0.),24.);
    float top=max(0.,dot(norm,normalize(vec3(.45,.85,-.44))));
    col=tint*(.036+grit*.061+(.27+.25*grit)*top+rim*(.14+.65*top)+spot*(.3+grit*.45)+tube*mix(.04,.52,steel));
    col+=fire*pow(max(0.,dot(norm,normalize(normalize(toLamp)+V))),8.)*.74;
    col+=fire*rim*diffuse*.75;
    if(kind==1.){
      vec2 uv=vec2(atan(N.z,N.x),asin(N.y))*.47;
      vec3 chips=texture2D(rock,uv*1.9).rgb;
      vec3 fine=texture2D(rock,uv*4.+chips.r*.028).rgb;
      float mica=smoothstep(.48,.72,fine.r+chips.g*.22-.1);
      float fissure=1.-smoothstep(.0,.025,abs(chips.r+.12*fine.r-.5));
      col=col*(.59+.76*chips.r+.59*(fine.g-.5))*(1.-fissure*.73)+vec3(.44,.42,.39)*mica*mica*(.045+.68*top+rim*.45);
    }
 }
 if(kind==3.)col=vec3(.014,.015,.017)*(1.+grit)+max(0.,N.x)*vec3(.043);
 float glow=(.28+cement*.75)*diffuse*1.8/(.34+sq(distanceLight)*.38);
 if(room==0.){
    glow+=.9*exp(-abs(p.x-.68)*1.7-abs(p.z+1.7)*1.4-max(0.,p.y-7.)*3.)*cement;
    glow+=.7*exp(-length((p-vec3(2.,.4,-2.))*vec3(.39,1.,.48)))*cement;
    col*=.58+.42*smoothstep(-4.,4.,p.x);
 }
 if(room==4.) glow+=.87*exp(-abs(p.z+1.)*.48-abs(abs(p.x-3.3)-2.55))*(.36+cement);
 if(room==2.||room==1.)glow*=.04;
 col=col*brightness+fire*glow;
 float dist=length(cameraPosition-p);
 float fog=smoothstep(13.,42.,dist);
 if(room==0.){
    float haze=(.06+.78*exp(-max(0.,p.y)*.4))*smoothstep(10.,25.,dist);
    col=mix(col,vec3(.78,.737,.695),sat(fog*.72+haze*.68));
 }else col=mix(col,vec3(.19,.19,.21),fog*.95);
 if(daylight>.5){
   float paper=clamp(.29+.37*cement+.24*sky+.1*N.y,.24,.98);
   if(kind==0.)col=vec3(paper*mix(.82,1.,ao)-.11*seam-.18*pit+.045*glow);
   if(kind==2.)col=col*.67+vec3(.27+.15*N.y);
   col=mix(col,vec3(.92),fog*.68);
 }
 gl_FragColor=vec4(col,1.);
}`
export const skyFragment =
  common +
  `
void main(){
 vec2 uv=p.xy*.019+vec2(time*.001,0.);
 float c=cloud(uv).r;
 float t=cloud(uv*2.5+vec2(c*.105,0.)).r;
 float k=.34+c*.43+t*.36+.27*exp(-abs(p.y-1.)*.12);
 vec3 col=mix(vec3(.41,.41,.435),vec3(1.,.964,.90),smoothstep(.43,1.13,k));
 if(room>3.)col=mix(vec3(.07,.068,.09),vec3(.98,.86,.76),sat(k-.39-.13*abs(p.y)+.34));
 gl_FragColor=vec4(col,1.);
}`
export const floorFragment =
  common +
  `
uniform sampler2D refl;
uniform vec2 resolution;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 q=p.xz;
 vec3 a=texture2D(rock,q*.27).rgb,b=texture2D(rock,q*vec2(.8,1.8)).rgb;
 float wet=smoothstep(.1,.9,a.r+.22*(b.r-.5));
 float grain=(a.g+b.g-1.)*.065;
 vec2 tile=abs(fract(q/vec2(2.35,1.8)+.24)-.5);
 float line=1.-smoothstep(.001,.003,min(tile.x,tile.y));
 vec2 warp=vec2((a.g-.5)*.006,(b.r-.5)*.04+grain*.25)*(1.25-wet)+vec2(0.,.018*line);
 vec2 reflected=vec2(uv.x,1.-uv.y)+warp;
 vec3 mirror=texture2D(refl,reflected).rgb*.5+texture2D(refl,reflected+vec2(.002,.007)).rgb*.25+texture2D(refl,reflected-vec2(.002,.007)).rgb*.25;
 float f=1.-max(0.,normalize(cameraPosition-p).y);
 vec3 col=vec3(.043+.044*a.r+grain)+mirror*(.24+.47*wet)*f;
 col+=pow(mirror,vec3(3.))*.35;
 if(daylight>.5)col=vec3(.53+.19*wet)+.281*mirror+grain;
 col*=1.-.52*line;
 if(room==0.){
   col*=1.-.7*exp(-length((q-vec2(4.35,1.))*vec2(.75,1.24)));
   col+=fire*(daylight>.5?.09:.55)*exp(-abs(p.x-.7)*2.-.22*abs(p.z+1.))*(.4+wet);
 }
 gl_FragColor=vec4(col,1.);
}`

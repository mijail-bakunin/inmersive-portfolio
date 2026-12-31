export const quadVertex = `
varying vec2 vUv;
void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }`
export const postFragment = `
uniform sampler2D first, second;
uniform float progress,energy,time,grain,curve,exposure,bloom,crt,cut,drive,daylight,machine,human,tissue,city,continuous,water;
uniform vec2 px;
uniform vec4 humanBounds,cityOptics;
uniform vec4 factorySparks[5];
varying vec2 vUv;
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float bubbleLayer(vec2 uv,float scale,float speed){
  vec2 q=uv*scale+vec2(0.,-time*speed);
  vec2 cell=floor(q), f=fract(q);
  vec2 seed=vec2(random(cell),random(cell+vec2(21.7,13.2)));
  vec2 center=.24+seed*.52;
  center.x+=.035*sin(time*1.7+seed.y*17.);
  vec2 d=f-center;
  float radius=.035+.14*seed.x;
  float r=length(d)/radius;
  float rim=exp(-abs(r-.88)*13.);
  float glint=exp(-length(d/radius-vec2(-.36,.42))*8.);
  return (rim*.20+glint*.55)*step(.58,seed.y);
}
float printValue(vec3 c){
  // The original warm key light is exposed through a red-sensitive monochrome stock.
  return dot(c,vec3(.42,.46,.12))+.088*max(0.,c.r-c.b);
}
float shot(sampler2D frame,vec2 uv,float blur){
  float c=printValue(texture2D(frame,uv).rgb);
  if(blur>.01) {
    vec2 stepY=vec2(px.x,5.*px.y)*blur;
    c=c*.6+.2*printValue(texture2D(frame,uv+stepY).rgb)+.2*printValue(texture2D(frame,uv-stepY).rgb);
  }
  if(bloom>.5){
    float light=0.;
    for(int i=0;i<6;i++){
      float a=float(i)*2.4;
      vec2 delta=vec2(cos(a),sin(a))*px*(2.+float(i)*1.7);
      light+=max(printValue(texture2D(frame,uv+delta).rgb)-.53,0.);
    }
    c+=light*.08*bloom;
  }
  return c;
}
vec3 cityACES(vec3 c) {
  const mat3 inputMat=mat3(vec3(.59719,.076,.0284),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
  const mat3 outputMat=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));
  c=inputMat*(max(c,vec3(0.))*1.05/.6);
  vec3 a=c*(c+.0245786)-.000090537;
  vec3 b=c*(.983729*c+.432951)+.238081;
  return clamp(outputMat*(a/b),0.,1.);
}
vec3 citySRGB(vec3 c) {
  return mix(1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,12.92*c,vec3(lessThanEqual(c,vec3(.0031308))));
}
void main(){
  vec2 xy=vUv-.5;
  float r=dot(xy,xy);
  float frame=floor(time*20.);
  float line=floor(gl_FragCoord.y);
  float noise=random(vec2(line,frame))-.5;
  // A single continuous curved gate. Both frames share the same tangent at the join.
  float bow=cut==0.?.24:cut==1.?-.34:cut==2.?.38:-.21;
  vec2 st=.5+xy*(1.+curve*(energy+.25*drive)*(r-.50));
  float seam=st.y-progress+energy*bow*(xy.x*xy.x-.064);
  float wave=exp(-abs(seam)*32.)*energy;
  float band=exp(-abs(xy.y-.24*sin(time*.61))*77.)*crt;
  st.x+=(noise*.069+.014*sin(line*.43))*wave+noise*.025*band;
  st+=water*vec2(sin(vUv.y*39.+time*2.4),cos(vUv.x*34.-time*2.))* .006;
  st.y=fract(seam);
  float turn=(st.y-.5);
  st.x=.5+(st.x-.5)*(1.-energy*(.095+.13*turn))+energy*turn*bow*.34;
  // Refraction at the transit projection and a restrained anamorphic edge.
  float scanPass=cityOptics.x;
  st.x+=scanPass*(sin(line*.16+frame*.8)*.0018+noise*.0025);
  if(continuous>.5) { st=vUv; wave=0.; }
  vec2 uv=clamp(st,px,1.-px);
  float blur=wave*2.2+energy*.66+smoothstep(.15,.5,r)*drive;
  float lum=seam>=0.?shot(first,uv,blur):shot(second,uv,blur);
  vec3 raw=seam>=0.?texture2D(first,uv).rgb:texture2D(second,uv).rgb;
  if(continuous>.5) {
    lum=mix(shot(first,uv,blur),shot(second,uv,blur),progress);
    raw=mix(texture2D(first,uv).rgb,texture2D(second,uv).rgb,progress);
  }
  if(cityOptics.y>.01 && city>.5){
    vec2 smear=vec2(.0015,.006)*cityOptics.y;
    vec3 a=texture2D(first,clamp(uv+smear,px,1.-px)).rgb;
    vec3 b=texture2D(first,clamp(uv-smear,px,1.-px)).rgb;
    raw=mix(raw,(a+b+raw*2.)*.25,.55*cityOptics.y);
  }
  lum*=1.-mix(.54,.135,daylight)*smoothstep(.145,.59,r);
  lum=clamp((lum-.16)*1.09+.152,.012,1.);
  lum=mix(lum,.78,wave*(.095+.32*abs(noise)));
  float scan=.5+.5*cos(gl_FragCoord.y*3.141593);
  float mask=.5+.5*sin(gl_FragCoord.x*2.0944);
  lum*=1.-crt*(.094*scan+.045*mask);
  float dust=random(gl_FragCoord.xy+mod(floor(time*14.),500.))-.5;
  lum+=dust*grain*(.52+1.4*sqrt(lum*(1.-lum)))+.014*noise*crt;
  vec3 silver=mix(vec3(.893,.953,1.06),vec3(1.018,1.,.956),smoothstep(.05,.8,lum));
  vec3 printTone=mix(vec3(.061,.078,.092),vec3(.995,.976,.928),clamp(lum,0.,1.));
  vec3 base=mix(lum*silver*exposure,printTone,daylight);
  base+=(raw-vec3(dot(raw,vec3(.333333))))*city*(1.-daylight*.35)*.9;
  vec3 cityTone=citySRGB(cityACES(raw));
  cityTone*=1.-.23*smoothstep(.15,.57,r);
  base=mix(base,cityTone,city*.96*(1.-daylight*.4));
  base+=dust*.04*city*(.55+.45*(1.-dot(cityTone,vec3(.333333))));
  float edgeChrom=scanPass*.002+city*.0007;
  if(edgeChrom>.0001){
    vec2 shift=xy*dot(xy,xy)*edgeChrom;
    vec3 ca=texture2D(first,clamp(uv+shift,px,1.-px)).rgb;
    vec3 cb=texture2D(first,clamp(uv-shift,px,1.-px)).rgb;
    base+=vec3(ca.r-raw.r,0.,cb.b-raw.b)*city;
  }
  float flareY=abs(vUv.y-(.53+.09*sin(cityOptics.w*18.)));
  float flareX=abs(vUv.x-(.7-(cityOptics.w-.35)*4.));
  float streak=exp(-flareY*250.)*exp(-flareX*4.5)+exp(-flareY*43.)*exp(-flareX*12.)*.38;
  base+=mix(vec3(.035,.65,.75),vec3(1.,.33,.06),smoothstep(.43,.49,cityOptics.w))*streak*cityOptics.z*.42*city;
  float rawHigh=max(raw.r,max(raw.g,raw.b));
  float rawLow=min(raw.r,min(raw.g,raw.b));
  vec2 portraitCoord=abs((vUv-humanBounds.xy)/max(humanBounds.zw,vec2(.001)));
  float portraitMask=1.-smoothstep(.92,1.14,max(portraitCoord.x,portraitCoord.y));
  float chroma=smoothstep(.025,.13,rawHigh-rawLow)*human*portraitMask;
  vec3 rawGray=vec3(dot(raw,vec3(.333333)));
  base+=(raw-rawGray)*chroma*2.15*(1.-tissue);
  base+=(raw-rawGray)*tissue*portraitMask*.78;
  vec3 sparkColor=vec3(0.);
  float sparkEnergy=0.;
  for(int i=0;i<5;i++){
    vec4 emitter=factorySparks[i];
    float phase=fract(time*.78+emitter.w);
    if(emitter.z>.5&&phase<.2){
      float life=phase/.2;
      float side=mod(float(i),2.)*2.-1.;
      vec2 delta=(vUv-emitter.xy)/px-vec2(side*life*3.,life*4.);
      float radius=dot(delta,delta);
      float core=exp(-radius*.3);
      float trail=exp(-abs(delta.x*.68+delta.y*.73)*1.4)*exp(-abs(delta.x*.73-delta.y*.68)*.22);
      float strength=(1.-life)*(.76*core+.24*trail)*(.78+.22*sin(time*61.+float(i)*5.));
      vec3 tint=mod(float(i),2.)<.5?vec3(1.,.13,.035):vec3(1.,.4,.08);
      sparkColor+=tint*strength;
      sparkEnergy+=strength;
    }
  }
  base=mix(base,sparkColor/max(sparkEnergy,.001),min(.9,sparkEnergy*machine));
  base=mix(base,base*vec3(.68,.87,.96)+vec3(.035,.075,.095),water*.78);
  if(water>.001){
    vec2 wuv=vUv*vec2(px.y/px.x,1.);
    vec2 cone=vec2((vUv.x-.5)*px.y/px.x,1.23-vUv.y);
    float beam=atan(cone.x,cone.y);
    float rays=.5+.25*sin(beam*22.+time*1.4+sin(beam*34.))+.25*sin(beam*57.-time);
    float sun=exp(-length(cone)*2.6)*(.64+.60*rays);
    vec3 deep=vec3(.018,.047,.066)+sun*vec3(.38,.51,.56)+grain*dust;
    base=mix(base,deep,smoothstep(.2,1.,water)*.98);
    float bubbles=bubbleLayer(wuv,12.,1.1)+bubbleLayer(wuv+vec2(.31,.74),27.,1.8)*.55;
    base+=vec3(.66,.80,.86)*bubbles*water;
  }
  gl_FragColor=vec4(base,1.);
}`

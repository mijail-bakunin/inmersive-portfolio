export const quadVertex = `
varying vec2 vUv;
void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }`
export const postFragment = `
uniform sampler2D first, second;
uniform float progress,energy,time,grain,curve,exposure,bloom,crt,cut,drive,daylight;
uniform vec2 px;
varying vec2 vUv;
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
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
  st.y=fract(seam);
  float turn=(st.y-.5);
  st.x=.5+(st.x-.5)*(1.-energy*(.095+.13*turn))+energy*turn*bow*.34;
  vec2 uv=clamp(st,px,1.-px);
  float blur=wave*2.2+energy*.66+smoothstep(.15,.5,r)*drive;
  float lum=seam>=0.?shot(first,uv,blur):shot(second,uv,blur);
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
  gl_FragColor=vec4(mix(lum*silver*exposure,printTone,daylight),1.);
}`

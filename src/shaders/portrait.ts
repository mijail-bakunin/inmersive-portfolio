import { facialStages, registerPortrait } from './facialStages'

export const portraitVertex = `
${registerPortrait}
uniform sampler2D portrait;
uniform float time,pressure,pulse;
uniform vec2 cursor;
varying vec2 portraitUv, skinUv, muscleUv, boneUv;
varying float imageLight;
float hash(vec2 p){return fract(sin(dot(p,vec2(13.11,73.983)))*43758.5453);}
void main(){
  portraitUv=uv;
  registerLayers(uv,skinUv,muscleUv,boneUv);
  vec3 p=position;
  imageLight=dot(texture2D(portrait,uv).rgb,vec3(.2126,.7152,.0722));
  float distanceToCursor=length((uv-cursor)*vec2(1.,1.45));
  float hover=max(pressure,pulse)*(1.-smoothstep(.008,.3,distanceToCursor));
  p.z+=smoothstep(.04,.78,imageLight)*.052+hover*.035;
  float row=step(.982,hash(vec2(floor(uv.y*172.),floor(time*4.1))));
  p.x+=row*sin(time*19.+uv.y*37.)*(.008+pressure*.028);
  p.x+=hover*sin(time*17.+uv.y*58.)*.014;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
}`

export const portraitFragment = `
uniform sampler2D portrait;
uniform float amount,held,pressure,pulse,phase,time,daylight;
uniform vec2 cursor;
uniform vec2 flow;
varying vec2 portraitUv, skinUv, muscleUv, boneUv;
varying float imageLight;
float hash(vec2 p){return fract(sin(dot(p,vec2(13.11,73.983)))*43758.5453);}
${facialStages}
void main(){
  vec2 uv=portraitUv;
  float frame=floor(time*3.8);
  vec2 cursorDelta=(uv-cursor)*vec2(1.,1.45);
  float cursorDistance=length(cursorDelta);
  float hoverField=max(pressure,pulse)*(1.-smoothstep(.008,.3,cursorDistance));
  vec2 cursorMotion=flow*vec2(1.,1.45);
  float cursorSpeed=clamp(length(cursorMotion)*.38,0.,1.3);
  float movement=smoothstep(.018,.36,cursorSpeed);
  vec2 travel=cursorSpeed>.015?normalize(cursorMotion):vec2(0.,-1.);
  vec2 radial=cursorDistance>.0001?cursorDelta/cursorDistance:vec2(0.,1.);
  vec2 tangent=vec2(-radial.y,radial.x);
  vec2 flowTangent=vec2(-travel.y,travel.x);
  float behind=max(0.,-dot(cursorDelta,travel));
  float across=abs(dot(cursorDelta,flowTangent));
  float wake=(1.-smoothstep(.025,.22,across))*exp(-behind*2.8)*smoothstep(.008,.05,behind)*movement;
  float ripple=sin(cursorDistance*38.-time*9.);
  float liquidWeight=clamp(hoverField*(.42+movement*.58)+wake*.72,0.,1.);
  vec2 liquidOffset=(radial*(.005+ripple*.003)+tangent*(ripple*.004+movement*.002)+travel*(movement*.004))*liquidWeight;
  float burst=step(.976,hash(vec2(frame,floor(uv.y*71.))))*hoverField;
  float slice=step(.952,hash(vec2(floor(uv.y*184.),floor(time*6.2))))*hoverField;
  float glitchPulse=step(.73,hash(vec2(floor(time*18.),floor(uv.y*63.))));
  float cyberGlitch=hoverField*glitchPulse;
  float cyberLine=hoverField*step(.91,hash(vec2(floor(uv.y*221.),floor(time*12.))));
  float palette=hash(vec2(floor(uv.y*51.),floor(time*8.)));
  vec3 glitchTint=vec3(.04,.79,.9);
  glitchTint=mix(glitchTint,vec3(.56,.25,1.),step(.2,palette));
  glitchTint=mix(glitchTint,vec3(.96,.12,.22),step(.4,palette));
  glitchTint=mix(glitchTint,vec3(.15,.39,1.),step(.6,palette));
  glitchTint=mix(glitchTint,vec3(.2,.9,.43),step(.8,palette));
  float shift=slice*(.002+burst*.033+pressure*.008)+cyberGlitch*.026+cyberLine*.02;
  vec3 source;
  source.r=texture2D(portrait,uv+liquidOffset+vec2(shift,0.)).r;
  source.g=texture2D(portrait,uv+liquidOffset+vec2(cyberGlitch*.002,0.)).g;
  source.b=texture2D(portrait,uv+liquidOffset-vec2(shift*1.45+cyberGlitch*.02,0.)).b;
  float lum=mix(dot(source,vec3(.2126,.7152,.0722)),imageLight,.08);
  float tone=pow(max(lum,0.),.62);
  vec4 surface=vec4(vec3(.014,.014,.022)+tone*vec3(.52,.5,.58),smoothstep(.008,.035,lum));
  float edge=tissueEdge(uv);
  vec4 progress=layerTravel(amount);
  vec4 revealLayer=smoothstep(vec4(edge-.046),vec4(edge+.046),progress);
  vec2 distortion=liquidOffset+vec2(shift*.46,0.);
  if(progress.x>0. && progress.y<1.) {
    surface=mix(surface,photoLayer(texture2D(skinTex,skinUv+distortion).rgb),revealLayer.x);
  }
  if(progress.y>0. && progress.z<1.) {
    surface=mix(surface,photoLayer(texture2D(muscleTex,muscleUv+distortion).rgb),revealLayer.y);
  }
  if(progress.z>0.) {
    surface=mix(surface,photoLayer(texture2D(boneTex,boneUv+distortion).rgb),revealLayer.z);
  }
  // Only key out the background near the contour. The deep shadows around
  // eyes, nostrils and lips are part of the image, even against ivory.
  float interior=1.-smoothstep(.82,1.,length((uv-vec2(.51,.515))*vec2(2.68,2.97)));
  float mask=max(surface.a,interior)*(1.-revealLayer.w);
  float dissolve=hoverField*.96*(1.-held);
  if(mask<.012 || dissolve>edge)discard;
  float fracture=1.-smoothstep(.006,.046,abs(dissolve-edge));
  vec4 distanceToEdge=abs(progress-edge);
  vec2 nearest=min(distanceToEdge.xy,distanceToEdge.zw);
  float flake=1.-smoothstep(.005,.055,min(nearest.x,nearest.y));
  vec3 c=surface.rgb+vec3(.15,.115,.085)*flake;
  float fringe=burst*.2+slice*pressure*.06+cyberGlitch*.32;
  c.r+=max(0.,source.r-source.g)*fringe*.14;
  c.b+=max(0.,source.b-source.g)*fringe*.22;
  c+=vec3(.012,.005,.028)*smoothstep(.35,.94,uv.x)*smoothstep(.15,.72,uv.y);
  c+=vec3(.105,.018,.29)*hoverField*.34;
  c+=glitchTint*cyberGlitch*.28;
  c+=glitchTint*cyberLine*.42;
  c*=mix(1.,1.12,daylight);
  float socket=pressure*(1.-smoothstep(.025,.31,length(uv-cursor)));
  c+=vec3(.075,.022,.19)*socket*.48;
  vec2 q=uv*vec2(76.,114.);
  vec2 line=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.0001));
  float wire=1.-smoothstep(.05,.92,min(line.x,line.y));
  float travelReveal=smoothstep(.025,.18,abs(phase))*smoothstep(.42,.85,uv.x+phase*.085);
  float wirePatch=hoverField*(1.-smoothstep(.045,.12,cursorDistance));
  float reveal=max(travelReveal,wirePatch);
  vec3 wireTone=mix(vec3(.66,.7,.82)+vec3(.055,.025,.12),vec3(.68,.24,.96),hoverField*.62);
  c=mix(c,c*.18+wireTone,wire*mask*reveal*.86);
  float scan=1.-smoothstep(.18,.52,abs(fract(uv.y*184.+time*.12)-.5));
  c+=vec3(.025,.027,.043)*scan*mask*.22;
  c+=vec3(.34,.29,.55)*fracture*mask*.34;
  float tear=step(.997,hash(vec2(floor(uv.y*128.),frame)))*burst;
  c=mix(c,c.bgr,tear*.56);
  gl_FragColor=vec4(c,mask);
}`

export const portraitDustVertex = `
${registerPortrait}
uniform sampler2D portrait;
uniform float amount,held,pressure,pulse,time;
uniform vec2 resolution;
uniform vec2 cursor;
uniform vec2 flow;
attribute vec3 seed;
attribute vec2 imageUv;
varying vec4 particleColor;
varying float scatter;
varying float hover;
varying float chromatic;
varying float released;
varying float stageVisibility;
${facialStages}
void main(){
  vec2 skinUv, muscleUv, boneUv;
  registerLayers(imageUv,skinUv,muscleUv,boneUv);
  vec4 progress=layerTravel(amount);
  float edge=tissueEdge(imageUv);
  float wave=progress.x;
  if(amount<.23) {
    float luma=dot(texture2D(portrait,imageUv).rgb,vec3(.2126,.7152,.0722));
    vec3 stone=vec3(.28,.29,.34)+vec3(.09,.035,.19)*smoothstep(.08,.5,luma);
    particleColor=vec4(stone,smoothstep(.008,.035,luma));
  } else if(amount<.46) {
    particleColor=photoLayer(texture2D(skinTex,skinUv).rgb);
    wave=progress.y;
  } else if(amount<.79) {
    particleColor=photoLayer(texture2D(muscleTex,muscleUv).rgb);
    wave=progress.z;
  } else {
    particleColor=photoLayer(texture2D(boneTex,boneUv).rgb);
    wave=progress.w;
  }
  float age=max(0.,wave-edge);
  released=smoothstep(edge-.055,edge+.04,wave);
  if(amount<.79) {
    released*=1.-smoothstep(.06,.34,age);
    released*=1.-smoothstep(.90,1.,wave);
  } else {
    age+=smoothstep(.94,1.,amount)*.65;
  }
  stageVisibility=1.-smoothstep(.945,1.,amount);
  vec3 p=position;
  vec2 delta=(imageUv-cursor)*vec2(1.,1.5);
  float distanceToCursor=length(delta);
  float cursorHover=max(pressure,pulse)*(1.-smoothstep(.006,.245,distanceToCursor));
  vec2 radial=distanceToCursor>.0001?delta/distanceToCursor:vec2(0.,1.);
  vec2 tangent=vec2(-radial.y,radial.x);
  vec2 cursorMotion=flow*vec2(1.,1.5);
  float speed=clamp(length(cursorMotion)*.38,0.,1.3);
  float movement=smoothstep(.018,.36,speed);
  vec2 travel=speed>.015?normalize(cursorMotion):vec2(0.,-1.);
  vec2 flowTangent=vec2(-travel.y,travel.x);
  float behind=max(0.,-dot(delta,travel));
  float across=abs(dot(delta,flowTangent));
  float wake=(1.-smoothstep(.025,.22,across))*exp(-behind*2.8)*smoothstep(.008,.05,behind)*movement;
  float ripple=sin(distanceToCursor*38.-time*9.+seed.x*7.+seed.y*3.);
  float fluid=clamp(cursorHover*(.42+movement*.58)+wake*.72,0.,1.);
  vec2 force=radial*(.18+movement*.16)+tangent*(.24+ripple*.09)+travel*(movement*.22);
  p.xy+=force*fluid*(.85+seed.z*.3);
  p.xy+=radial*ripple*fluid*.075;
  p.z+=fluid*(.03+movement*.055+ripple*.018);
  hover=max(cursorHover,wake*.82);
  float hoverScatter=smoothstep(.035,.68,max(0.,hover*(.5+speed*.68)-seed.x*.54))*(1.-held);
  scatter=max(released,max(hoverScatter,wake*.75));
  float flight=age*step(.0001,released);
  p+=flight*vec3((seed.x-.47)*3.2,(seed.y-.42)*2.5,(seed.z-.5)*2.8+.6);
  p.x+=flight*.32*sin(time*1.4+seed.y*27.);
  chromatic=fract(seed.x*.73+seed.z*.29+imageUv.x*.68);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp((.012+seed.x*.019+scatter*.015+hover*.032)*resolution.y/max(1.,-mv.z),1.,5.2);
}`

export const portraitDustFragment = `
varying vec4 particleColor;
varying float scatter;
varying float hover;
varying float chromatic;
varying float released;
varying float stageVisibility;
void main(){
  float dotMask=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
  vec3 cyber=vec3(.035,.72,.98);
  cyber=mix(cyber,vec3(.56,.25,1.),step(.2,chromatic));
  cyber=mix(cyber,vec3(.96,.12,.22),step(.4,chromatic));
  cyber=mix(cyber,vec3(.15,.39,1.),step(.6,chromatic));
  cyber=mix(cyber,vec3(.2,.9,.43),step(.8,chromatic));
  vec3 color=mix(particleColor.rgb,cyber,hover*.9);
  float visible=clamp(scatter*.9+released*.32+hover*.78,0.,.98);
  gl_FragColor=vec4(color,visible*particleColor.a*dotMask*stageVisibility);
}`

// Shared by the surface and particles so a hole releases its own material.
export const facialStages = `
float ellipseDistance(vec2 p,vec2 center,vec2 radius,float tilt){
  vec2 q=p-center;
  q.x+=q.y*tilt;
  return length(q/radius);
}
float faceOutline(vec2 p){
  float y=p.y;
  float left=mix(.48,.32,smoothstep(.29,.40,y));
  left=mix(left,.245,smoothstep(.40,.53,y));
  left=mix(left,.285,smoothstep(.57,.69,y));
  left=mix(left,.36,smoothstep(.69,.78,y));
  left=mix(left,.49,smoothstep(.78,.84,y));
  float right=mix(.63,.77,smoothstep(.29,.40,y));
  right=mix(right,.90,smoothstep(.40,.53,y));
  right=mix(right,.88,smoothstep(.57,.69,y));
  right=mix(right,.76,smoothstep(.69,.78,y));
  right=mix(right,.61,smoothstep(.78,.84,y));
  return smoothstep(left-.012,left+.012,p.x)*(1.-smoothstep(right-.012,right+.012,p.x))
    *smoothstep(.285,.32,y)*(1.-smoothstep(.815,.85,y));
}
float cavityDistance(vec2 p){
  float d=ellipseDistance(p,vec2(.47,.363),vec2(.052,.026),.4);
  d=min(d,ellipseDistance(p,vec2(.64,.364),vec2(.039,.026),-.5));
  d=min(d,ellipseDistance(p,vec2(.275,.523),vec2(.025,.032),.3));
  d=min(d,ellipseDistance(p,vec2(.345,.568),vec2(.049,.040),.5));
  d=min(d,ellipseDistance(p,vec2(.406,.620),vec2(.026,.036),.7));
  d=min(d,ellipseDistance(p,vec2(.824,.499),vec2(.028,.030),-.4));
  d=min(d,ellipseDistance(p,vec2(.751,.551),vec2(.060,.039),-.7));
  d=min(d,ellipseDistance(p,vec2(.697,.623),vec2(.032,.035),-.6));
  d=min(d,ellipseDistance(p,vec2(.465,.771),vec2(.037,.025),.3));
  d=min(d,ellipseDistance(p,vec2(.624,.757),vec2(.047,.027),-.5));
  return d+.075*sin(p.x*213.+p.y*87.)+.045*sin(p.x*391.-p.y*256.);
}
float cavityCut(float distance,float growth){
  return smoothstep(0.,.08,growth)*(1.-smoothstep(growth-.055,growth+.055,distance));
}
`

export const facialFibers = `
float muscleStrands(vec2 p){
  float side=p.x<.54?-1.:1.;
  float forehead=p.x+(p.x-.54)*(p.y-.41)*2.8;
  float cheek=p.x+side*.73*(p.y-.55);
  float jaw=p.x+side*.27*(p.y-.70);
  float phase=mix(forehead,cheek,smoothstep(.48,.55,p.y));
  phase=mix(phase,jaw,smoothstep(.67,.76,p.y));
  phase+=.0025*sin(p.y*48.+p.x*19.)+.0012*sin(p.y*112.-p.x*31.);
  float frequency=phase*740.;
  float aa=1.-smoothstep(1.5,3.5,fwidth(frequency));
  float thread=sin(frequency+1.1*sin(phase*153.));
  float fascicle=sin(phase*184.+sin(p.y*35.)*.65);
  return thread*aa*.65+fascicle*.35;
}
`

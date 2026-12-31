// Each edition has the same 2:3 framing. Register the eye line, nose, mouth
// and chin to the marble once per vertex. The outer silhouette stays uncropped.
export const registerPortrait = `
void registerLayers(vec2 uv, out vec2 skin, out vec2 muscle, out vec2 bone) {
  float y=1.-uv.y;
  float rightEye=smoothstep(.33,.675,uv.x);
  float face=smoothstep(.06,.32,uv.x)*(1.-smoothstep(.71,.97,uv.x));
  float eyeRow=mix(.489,.458,rightEye);
  float noseRow=mix(.595,.59,rightEye);
  float eyes=smoothstep(.222,eyeRow,y);
  float nose=smoothstep(eyeRow,noseRow,y);
  float lips=smoothstep(noseRow,.687,y);
  float jaw=smoothstep(.687,.855,y);
  float falloff=face*(1.-smoothstep(.855,1.,y));
  vec3 dy=vec3(.028,.031,.034)*eyes;
  dy=mix(dy,vec3(.012,.005,.024),nose);
  dy=mix(dy,vec3(.013,.003,.01),lips);
  dy=mix(dy,vec3(.008,.005,.015),jaw);
  vec3 dx=mix(vec3(.001,-.003,-.027),vec3(-.009,.003,.02),rightEye)*eyes;
  dx=mix(dx,vec3(-.005,-.003,0.),nose);
  dx=mix(dx,vec3(-.001,-.003,.003),lips);
  dx=mix(dx,vec3(-.004,-.002,-.002),jaw);
  skin=uv+falloff*vec2(dx.x,dy.x);
  muscle=uv+falloff*vec2(dx.y,dy.y);
  bone=uv+falloff*vec2(dx.z,dy.z);
}
`

// Both passes use the same release front, so grains leave the outgoing
// material where it fractures. Each interval ends in a clear resting image.
export const facialStages = `
uniform sampler2D skinTex, muscleTex, boneTex;
float tissueEdge(vec2 uv){
  vec2 cell=floor(uv*vec2(156.,232.));
  float grain=fract(sin(dot(cell,vec2(13.11,73.983)))*43758.5453);
  float patches=sin(uv.y*29.+sin(uv.x*20.)*2.)*sin(uv.x*31.+uv.y*11.);
  return .5+.54*(grain-.5)+.155*patches;
}
vec4 layerTravel(float progress) {
  return smoothstep(vec4(.0,.26,.50,.82),vec4(.17,.395,.73,.96),vec4(progress));
}
vec4 photoLayer(vec3 rgb) {
  float coverage=smoothstep(.00015,.0025,max(rgb.r,max(rgb.g,rgb.b)));
  return vec4(pow(rgb,vec3(.49))*.82,coverage);
}
`

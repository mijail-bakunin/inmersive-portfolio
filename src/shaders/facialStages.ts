// Each edition has the same 2:3 framing. Register the eye line, nose, mouth
// and chin to the marble once per vertex. The outer silhouette stays uncropped.
export const registerPortrait = `
void registerLayers(vec2 uv, out vec2 muscle, out vec2 bone) {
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
  vec2 dy=vec2(.031,.034)*eyes;
  dy=mix(dy,vec2(.005,.024),nose);
  dy=mix(dy,vec2(.003,.01),lips);
  dy=mix(dy,vec2(.005,.015),jaw);
  vec2 dx=mix(vec2(-.003,-.027),vec2(.003,.02),rightEye)*eyes;
  dx=mix(dx,vec2(-.003,0.),nose);
  dx=mix(dx,vec2(-.003,.003),lips);
  dx=mix(dx,vec2(-.002,-.002),jaw);
  muscle=uv+falloff*vec2(dx.x,dy.x);
  bone=uv+falloff*vec2(dx.y,dy.y);
}
`

// Both passes use the same release front, so grains leave the outgoing
// material where it fractures. Each interval ends in a clear resting image.
export const facialStages = `
uniform sampler2D muscleTex, boneTex;
float tissueEdge(vec2 uv){
  vec2 cell=floor(uv*vec2(156.,232.));
  float grain=fract(sin(dot(cell,vec2(13.11,73.983)))*43758.5453);
  float patches=sin(uv.y*29.+sin(uv.x*20.)*2.)*sin(uv.x*31.+uv.y*11.);
  return .5+.54*(grain-.5)+.155*patches;
}
vec3 layerTravel(float progress) {
  return smoothstep(vec3(.0,.50,.82),vec3(.25,.73,.96),vec3(progress));
}
vec3 marbleTone(float luminance) {
  return vec3(.014,.014,.022)+pow(max(luminance,0.),.62)*vec3(.52,.5,.58);
}
// Exposure is calibrated on the face region of each linear-light photograph.
const float muscleExposure=2.85;
const float boneExposure=1.25;
vec4 photoLayer(vec3 rgb,float exposure) {
  float coverage=smoothstep(.00015,.0025,max(rgb.r,max(rgb.g,rgb.b)));
  float luminance=dot(rgb,vec3(.2126,.7152,.0722))*exposure;
  return vec4(marbleTone(luminance),coverage);
}
`

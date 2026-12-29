import * as T from 'three'
import type { Kit } from '@/geometry/kit'
import { handGeometry, forearmGeometry } from '@/geometry/hand'
import { common } from '@/shaders/environment'

const skinVertex = `
  uniform vec3 elbow;
  uniform float rimHeight;
  attribute vec2 pigment;
  varying vec2 st, skin;
  varying vec3 p,n;
  void main() {
    vec3 point = position, N = normal;
    st = uv;
    skin = pigment;
    if (position.z > .08201) {
      // Cubic from the wrist into the off-screen arm. The moving frame is
      // transported along the tangent, without twisting at steep angles.
      vec3 wrist = vec3(.001,.022,.082), delta = elbow - wrist;
      vec3 handle = vec3(0.,0.,clamp(.7*length(delta),.105,.26));
      float t = (position.z-.082)/.4, s = 1.-t;
      vec3 center = wrist + handle*t*s*s + delta*t*t*(2.-t);
      vec3 tangent = normalize(handle*s*(1.-3.*t)+delta*t*(4.-3.*t));
      float a = 1./max(.001,1.+tangent.z);
      vec3 right = vec3(1.-a*tangent.x*tangent.x,-a*tangent.x*tangent.y,-tangent.x);
      vec3 up = cross(tangent,right);
      point = center + right*(point.x-wrist.x) + up*(point.y-wrist.y);
      N = mat3(right,up,tangent)*normal;
    } else {
      // A relaxed curl is released by the pads as the palm takes the weight.
      float bend = smoothstep(.002,.115,abs(modelMatrix[3].y-rimHeight));
      float u = max(0.,(-point.z-.03)/.095);
      point.y -= .013*bend*u*u;
      point.x *= 1.-.08*bend*u;
      N.z -= .274*bend*u*N.y;
    }
    vec4 world = modelMatrix*vec4(point,1.);
    p = world.xyz;
    n = normalize(mat3(modelMatrix)*N);
    gl_Position = projectionMatrix*viewMatrix*world;
  }`

function skinMaterial(k: Kit) {
  return k.material('altar-reach-skin', () =>
    k.shader(
      common +
        `
    varying vec2 skin;
    void main() {
      // Fine grain is attached to the skin even as the arm reaches out.
      float nail = skin.y;
      vec3 pore = texture2D(rock,st*.0057).rgb-.5;
      vec3 mottling = texture2D(rock,st*.00165+.19).rgb-.5;
      float textureWeight = 1.-.75*nail;
      vec3 grain = vec3(pore.g,mottling.g,pore.b+.33);
      vec3 N = normalize(n+textureWeight*(.21*grain+.06*mottling));
      vec3 V = normalize(cameraPosition-p);
      vec3 L = normalize(vec3(-.56,.77,-.68));
      vec3 H = normalize(L+V);
      float key = sat((dot(N,L)+.15)/1.15);
      float fill = sat(dot(N,normalize(vec3(.8,.3,.55))));
      float contour = 1.-sat(dot(N,V));
      float shine = sat(dot(N,H));
      float sheen = .065*pow(shine,9.)+(.09+.125*nail)*pow(shine,54.+35.*nail);
      float albedo = 1.+textureWeight*(.3*mottling.r+.14*pore.r+.12*mottling.g);
      // Sparse wet glints on the back of the hand. Vary both the normal and
      // the reflection to break up the otherwise even highlight on the skin.
      float dew = smoothstep(.025,.35,mottling.b)*sat(N.y);
      sheen += dew*(.31*pow(shine,13.)+.068);
      vec3 tint = mix(vec3(.58,.364,.259),vec3(.65,.451,.371),nail);
      vec3 col = tint*albedo*(.117+.88*key+.11*fill);
      col += vec3(.88,.91,.99)*(sheen+.13*contour*contour*key);
      col *= skin.x;
      if(daylight>.5) col = col*1.12+.052;
      gl_FragColor = vec4(col,1.);
    }`,
      { elbow: { value: new T.Vector3() }, rimHeight: { value: 0 } },
      skinVertex,
    ),
  ) as T.ShaderMaterial
}

function contactShadow(k: Kit, hand: T.Group, rimHeight: number) {
  const material = k.material('altar-hand-contact', () => {
    const m = k.shader(
      common +
        `
      uniform float rimHeight;
      float finger(vec2 q, vec2 start, vec2 stop, float width) {
        vec2 line = stop-start;
        vec2 d = q-start-line*sat(dot(q-start,line)/dot(line,line));
        return exp(-dot(d,d)/(width*width));
      }
      void main() {
        vec2 q = (st-.5)*vec2(180.,-194.) - vec2(10.,6.);
        float opacity = smoothstep(.97,.999,n.y)*(1.-smoothstep(.001,.044,abs(p.y-rimHeight)));
        float palm = exp(-sq(q.x/43.)-sq((q.y-22.)/72.));
        float pads = max(finger(q,vec2(-26.,11.),vec2(-67.,-38.),15.),
          finger(q,vec2(-31.,-22.),vec2(-45.,-102.),12.));
        pads = max(pads, finger(q,vec2(-10.,-22.),vec2(-13.,-115.),12.));
        pads = max(pads, finger(q,vec2(11.,-17.),vec2(18.,-104.),11.));
        pads = max(pads, finger(q,vec2(30.,-8.),vec2(46.,-80.),10.));
        float border = 1.-smoothstep(.37,.5,max(abs(st.x-.5),abs(st.y-.5)));
        gl_FragColor = vec4(0.,0.,0.,max(palm*.91,pads*.79)*opacity*border);
      }`,
      { rimHeight: { value: rimHeight } },
    )
    m.transparent = true
    m.depthWrite = false
    return m
  })
  const shadow = k.plane([-0.01, 0.0008, -0.006], 0.18, 0.194, material, hand)
  shadow.rotation.x = -Math.PI / 2
}

export function altarHand(k: Kit, rimHeight = 1.1) {
  const hand = k.group([0, 0, 0]),
    material = skinMaterial(k)
  material.uniforms.rimHeight.value = rimHeight
  k.mesh(k.geometry('altar-hand', handGeometry), material, [0, 0, 0], [1, 1, 1], hand)
  contactShadow(k, hand, rimHeight)
  return hand
}

export function altarForearm(k: Kit) {
  const material = skinMaterial(k)
  const mesh = k.mesh(k.geometry('altar-forearm', forearmGeometry), material, [0, 0, 0], [1, 1, 1])
  mesh.frustumCulled = false
  const inverse = new T.Quaternion()
  const elbow: T.Vector3 = material.uniforms.elbow.value
  function update(hand: T.Group, end: T.Vector3) {
    mesh.position.copy(hand.position)
    mesh.quaternion.copy(hand.quaternion)
    mesh.scale.copy(hand.scale)
    inverse.copy(hand.quaternion).invert()
    elbow.copy(end).sub(hand.position).applyQuaternion(inverse).divide(hand.scale)
  }
  return { mesh, update }
}

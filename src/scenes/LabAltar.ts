import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { type Kit } from '@/geometry/kit'
import { motion } from '@/experience/state'
import { compose, room, smooth } from '@/experience/transition'
import { getAltarPortrait, portraitVersion } from '@/experience/altarPortrait'
import { altarForearm, altarHand, altarVisitor } from './AltarSculpt'
import { altarStone } from './AltarStone'
import { waterLine, rimHeight } from '@/experience/labPath'
import { rng } from '@/lib/math'

export function labAltar(k: Kit) {
  const altar = k.group([0, 0, 15])
  altarStone(k, altar)
  const disk = new Reflector(new T.CircleGeometry(1.424, 128), {
    textureWidth: k.quality ? 768 : 384,
    textureHeight: k.quality ? 768 : 384,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      uniforms: {
        color: { value: new T.Color() },
        tDiffuse: { value: null },
        textureMatrix: { value: new T.Matrix4() },
        rock: { value: null },
        time: { value: 0 },
        daylight: { value: 0 },
        portrait: { value: null },
        showPortrait: { value: 0 },
        resolution: { value: null },
        live: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 reflectedUv, clip; varying vec2 waterUv;
        void main(){waterUv=uv; reflectedUv=textureMatrix*vec4(position,1.);
          clip=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=clip;}`,
      fragmentShader: `uniform sampler2D tDiffuse,rock,portrait; uniform float time,daylight,showPortrait,live;
        uniform vec2 resolution; varying vec4 reflectedUv,clip; varying vec2 waterUv;
        void main(){
          vec2 uv=waterUv;
          vec2 slope=texture2D(rock,uv*vec2(1.7,4.)+time*vec2(.014,-.021)).rg-.5;
          slope+=texture2D(rock,uv*vec2(2.,6.)+time*vec2(-.02,.025)).gr-.5;
          float center=length(uv-.5);
          vec2 warp=slope*vec2(.012,.018)+vec2(.001,.002)*sin(uv.y*124.+time*2.);
          vec4 projected=reflectedUv; projected.xy+=warp*projected.w;
          vec3 mirrored=texture2DProj(tDiffuse,projected).rgb;
          vec3 col=mix(vec3(.024,.043,.052),mirrored*.92,.87);
          vec2 aspect=vec2(resolution.x/resolution.y,1.);
          vec2 faceUv=(clip.xy/clip.w*.5+vec2(0.,-.24))*aspect/(.61*min(1.,aspect.x*1.6))+.5+warp*1.6;
          float mask=1.-smoothstep(.32,.5,length((faceUv-.5)*vec2(1.1,1.)));
          vec4 face=texture2D(portrait,clamp(faceUv,0.,1.));
          vec3 visitor=mix(face.rgb*.94,vec3(dot(face.rgb,vec3(.28,.58,.14)))*vec3(.69,.74,.78),live);
          float veil=showPortrait*mask;
          col=mix(col,col*.22+vec3(.012,.023,.029),veil);
          col=mix(col,visitor,face.a*veil*.93);
          col+=.065*slope.x+vec3(.12,.16,.19)*smoothstep(.975,1.,center*2.);
          if(daylight>.5) col=col*1.25+vec3(.065);
          gl_FragColor=vec4(col,1.);
        }`,
    },
  })
  const water = disk.material as T.ShaderMaterial
  water.uniforms.rock!.value = k.shared.rock.value
  water.uniforms.resolution!.value = k.resolution
  disk.position.y = waterLine
  disk.rotation.x = -Math.PI / 2
  altar.add(disk)
  k.disposers.push(() => disk.dispose())
  // The underside of the surface remains visible during the descent.
  const surface = k.material('water-underside', () => {
    const m = k.shader(
      `
      uniform float time; varying vec2 st;
      void main(){
        vec2 q=st*vec2(14.,20.);
        float a=sin(q.x*3.+sin(q.y*2.+time)*1.8+time*.6);
        float b=sin(q.y*3.4+sin(q.x*2.-time)*1.7);
        float caustic=pow(max(0.,1.-abs(a+b)*.5),8.);
        gl_FragColor=vec4(vec3(.08,.17,.21)+caustic*vec3(.38,.48,.51),.52+caustic*.3);
      }`,
      {},
      `varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    )
    m.side = T.BackSide
    m.transparent = true
    m.depthWrite = false
    return m
  })
  const underside = k.mesh(
    k.geometry('water-back', () => new T.CircleGeometry(1.424, 96)),
    surface,
    [0, waterLine - 0.005, 0],
    [1, 1, 1],
    altar,
  )
  underside.rotation.x = -Math.PI / 2

  const hand = altarHand(k, rimHeight),
    arm = altarForearm(k),
    visitor = altarVisitor(k)
  // Render the sculpted visitor into a local reflection texture. It shares the
  // renderer and remains entirely on the device.
  const portraitScene = new T.Scene(),
    portraitCamera = new T.OrthographicCamera(-0.3, 0.3, 0.3, -0.3, 0.1, 5)
  const portraitTarget = new T.WebGLRenderTarget(384, 384, { type: T.UnsignedByteType })
  const clearColor = new T.Color()
  portraitCamera.position.set(0, 0, 1.5)
  const feedTexture = k.trackTexture(new T.Texture())
  feedTexture.generateMipmaps = false
  feedTexture.minFilter = T.LinearFilter
  portraitScene.add(visitor.body)
  water.uniforms.portrait!.value = portraitTarget.texture
  k.disposers.push(() => portraitTarget.dispose())
  const original = disk.onBeforeRender.bind(disk)
  disk.onBeforeRender = (...args) => {
    const renderer = args[0],
      amount = smooth((motion.scroll - 1.777) / 0.029) * (1 - smooth((motion.scroll - 1.822) / 0.024))
    water.uniforms.showPortrait!.value = amount
    if (amount > 0.001 && !getAltarPortrait()) {
      const previous = renderer.getRenderTarget(),
        color = renderer.getClearColor(clearColor),
        alpha = renderer.getClearAlpha()
      try {
        renderer.setRenderTarget(portraitTarget)
        renderer.setClearColor(0x000000, 0)
        renderer.clear()
        renderer.render(portraitScene, portraitCamera)
      } finally {
        renderer.setRenderTarget(previous)
        renderer.setClearColor(color, alpha)
      }
    }
    original(...args)
  }
  const pose = [0, 0, 0, 0, 0, 0],
    eye = new T.Vector3(),
    start = new T.Vector3(),
    end = new T.Vector3(),
    target = new T.Vector3(0.2, rimHeight, 16.58)
  const rotation = new T.Euler(0, 0, 0, 'YXZ'),
    q = new T.Quaternion(),
    rest = new T.Quaternion()
  rest.setFromEuler(new T.Euler(0, 0.12, 0, 'YXZ'))
  let version = -1
  k.ticks.push((time) => {
    const p = motion.scroll
    disk.visible = p > 1.6 && p < 1.851
    altar.visible = p < 1.86
    water.uniforms.time!.value = time
    water.uniforms.daylight!.value = k.shared.daylight.value
    hand.visible = arm.mesh.visible = p > 1.754 && p < 1.843
    if (!hand.visible) return
    const narrow = 1 - T.MathUtils.smoothstep(k.resolution.x / k.resolution.y, 0.44, 1.05)
    target.x = 0.2 - 0.125 * narrow
    target.z = 15 + Math.sqrt(1.593 ** 2 - target.x ** 2)
    compose(pose, room.labyrinth, p - 1, 0, 100)
    eye.set(pose[0]!, pose[1]!, pose[2]!)
    q.setFromEuler(rotation.set(pose[3]!, pose[4]!, 0, 'YXZ'))
    const reach = smooth((p - 1.754) / 0.046) * (1 - smooth((p - 1.819) / 0.022))
    start.set(0.27, -0.55, -0.32).applyQuaternion(q).add(eye)
    hand.position.copy(start).lerp(target, reach)
    hand.quaternion.copy(q).slerp(rest, reach)
    end
      .set(0.39 - 0.22 * narrow, -0.44, 0.22)
      .applyQuaternion(q)
      .add(eye)
    arm.update(hand, end)
    visitor.body.rotation.set(0.08, Math.sin(p * 14) * 0.045, 0)
    const feed = getAltarPortrait(),
      v = portraitVersion()
    if (v !== version) {
      version = v
      if (feed) {
        feedTexture.image = feed
        feedTexture.needsUpdate = true
      } else feedTexture.image = null
      water.uniforms.live!.value = Number(!!feed)
      water.uniforms.portrait!.value = feed ? feedTexture : portraitTarget.texture
    }
  })
  const random = rng(519),
    bubbles = k.geometry('altar-bubbles', () => {
      const g = new T.BufferGeometry(),
        a = new Float32Array(450 * 3)
      for (let i = 0; i < 450; i++)
        a.set([(random() - 0.5) * 3, random() * 3, 13.6 + random() * 3.2], i * 3)
      g.setAttribute('position', new T.BufferAttribute(a, 3))
      return g
    })
  const bubbleMat = k.material(
    'altar-bubbles',
    () =>
      new T.ShaderMaterial({
        uniforms: { time: k.shared.time, amount: { value: 0 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float time,amount; varying float alpha;
      void main(){vec3 p=position; p.y=mod(p.y+time*(.35+fract(p.x*9.)*.5),3.)-1.7;
        p.x+=sin(time*2.+p.z*8.)*.07; vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv; gl_PointSize=clamp(9./max(.4,-mv.z),1.,14.);
        alpha=amount*.65;}`,
        fragmentShader: `varying float alpha; void main(){float d=length(gl_PointCoord-.5)*2.;
      float a=exp(-abs(d-.72)*12.)+(.2*(1.-smoothstep(.05,.38,length(gl_PointCoord-vec2(.35,.32)))));
      gl_FragColor=vec4(.65,.8,.86,a*alpha);}`,
      }),
  ) as T.ShaderMaterial
  const points = new T.Points(bubbles, bubbleMat)
  k.root.add(points)
  k.ticks.push(() => {
    const a = smooth((motion.scroll - 1.82) / 0.035) * (1 - smooth((motion.scroll - 1.91) / 0.065))
    bubbleMat.uniforms.amount!.value = a
    points.visible = a > 0.001
  })
}

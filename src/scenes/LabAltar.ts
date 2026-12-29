import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { type Kit } from '@/geometry/kit'
import { getAltarPortrait } from '@/experience/altarPortrait'
import { motion } from '@/experience/state'
import { relicMetal } from './LabRelics'

export function labAltar(k: Kit) {
  const altar=k.group([0,0,15])
  const stone=k.surface(0,.62), metal=k.surface(2,.84)
  const ring=(radius: number, tube: number, y: number, mat: T.Material) => {
    const o=k.mesh(new T.TorusGeometry(radius,tube,12,96),mat,[0,y,0],[1,1,1],altar)
    o.rotation.x=Math.PI/2
  }
  k.tube([0,.12,0],2.05,.24,stone,altar,64)
  ring(1.84,.19,.37,stone)
  ring(1.94,.035,.43,metal)
  ring(1.68,.045,.40,metal)
  for(let i=0;i<48;i++) {
    const a=i*Math.PI/24
    const mark=k.box([Math.sin(a)*1.83,.535,Math.cos(a)*1.83],[.018,.015,.12],metal,altar)
    mark.rotation.y=a
  }

  const figure=k.group([0,0,0],altar)
  const skin=relicMetal(k,true)
  k.ball([0,1.53,0],[.115,.15,.12],skin,figure,20)
  k.ball([0,1.53,.116],[.031,.045,.043],skin,figure,16)
  k.ball([0,1.625,-.027],[.119,.079,.119],k.surface(0,.31),figure,20)
  for (const s of [-1,1]) {
    k.ball([s*.113,1.53,0],[.028,.052,.035],skin,figure,12)
    k.ball([s*.047,1.56,.103],[.027,.012,.012],k.surface(0,.22),figure,12)
    k.ball([s*.062,1.50,.081],[.049,.041,.035],skin,figure,16)
  }
  k.tube([0,1.39,0],.071,.15,skin,figure,16)
  k.ball([0,1.16,0],[.235,.28,.14],skin,figure,20)
  k.ball([0,1.01,0],[.155,.22,.115],skin,figure,20)
  k.ball([0,.91,0],[.17,.17,.13],skin,figure,20)
  const limbs: T.Group[]=[]
  for(const s of [-1,1]) {
    const arm=k.group([s*.205,1.30,0],figure)
    k.ball([0,-.19,0],[.069,.22,.072],skin,arm,16)
    const elbow=k.group([0,-.35,0],arm)
    k.ball([0,-.17,0],[.054,.19,.055],skin,elbow,16)
    k.ball([0,-.34,0],[.05,.083,.036],skin,elbow,12)
    const leg=k.group([s*.099,.91,0],figure)
    k.ball([0,-.22,0],[.098,.265,.11],skin,leg,16)
    const knee=k.group([0,-.43,0],leg)
    k.ball([0,-.20,0],[.071,.24,.074],skin,knee,16)
    k.ball([0,-.42,.055],[.068,.054,.14],skin,knee,16)
    limbs.push(arm,elbow,leg,knee)
  }

  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx) throw new Error('Unable to create the altar reflection')
  const texture=k.trackTexture(new T.CanvasTexture(canvas))
  const disk=new Reflector(new T.CircleGeometry(1.65,96), {
    textureWidth:512, textureHeight:512, multisample:0, clipBias:.003,
    shader:{
      uniforms:{
        color:{value:new T.Color()}, tDiffuse:{value:null}, textureMatrix:{value:new T.Matrix4()},
        reflectionImage:{value:null}, rock:{value:null}, time:{value:0}, daylight:{value:0},
        showPortrait:{value:0},
      },
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 reflectedUv;
        varying vec2 waterUv;
        void main(){
          waterUv=uv;
          reflectedUv=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
    uniform sampler2D tDiffuse, reflectionImage, rock;
    uniform float time, daylight, showPortrait;
    varying vec4 reflectedUv;
    varying vec2 waterUv;
    void main(){
      vec2 uv=waterUv;
      float edge=length(uv-.5)*2.;
      vec2 grid=uv*7.;
      float rip=0.;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 cell=floor(grid)+vec2(float(x),float(y));
        vec2 seed=fract(sin(vec2(dot(cell,vec2(17.1,41.7)),dot(cell,vec2(73.2,19.3))))*43758.5);
        float age=fract(time*.46+seed.x*4.);
        float d=length(grid-cell-seed);
        float ring=exp(-abs(d-age*.72)*65.)*(1.-age);
        rip+=ring;
      }
      float center=length(uv-.5);
      float pulse=sin(center*100.-time*5.)*exp(-center*5.)*.016;
      vec2 warp=vec2(sin(uv.y*90.+time*2.),cos(uv.x*83.-time*2.))*(rip*.009+abs(pulse));
      vec4 projected=reflectedUv;
      projected.xy+=warp*projected.w;
      vec3 mirrored=texture2DProj(tDiffuse,projected).rgb;
      vec4 portrait=texture2D(reflectionImage,clamp(uv+warp,0.,1.));
      float grain=texture2D(rock,uv*2.+time*.003).r;
      vec3 col=mix(vec3(.025,.041,.049)+grain*.026,mirrored*.78,.78);
      col+=vec3(.18,.23,.25)*rip;
      col=mix(col,portrait.rgb*.57,portrait.a*.87*showPortrait);
      col+=vec3(.18,.20,.22)*smoothstep(.93,1.,edge);
      if(daylight>.5) col=col*1.3+vec3(.07);
      gl_FragColor=vec4(col,1.);
    }`,
    },
  })
  const water=disk.material as T.ShaderMaterial
  water.uniforms.reflectionImage!.value=texture
  water.uniforms.rock!.value=k.shared.rock.value
  disk.position.y=.405
  disk.rotation.x=-Math.PI/2
  altar.add(disk)
  k.disposers.push(()=>disk.dispose())
  let last=-1
  k.ticks.push((time) => {
    const scroll=motion.scroll
    const mobile=matchMedia('(pointer: coarse)').matches && innerWidth<900
    water.uniforms.time!.value=time
    water.uniforms.daylight!.value=k.shared.daylight.value
    water.uniforms.showPortrait!.value=Number(mobile && !!getAltarPortrait())
    const fall=T.MathUtils.smoothstep(scroll,1.77,1.9)
    figure.visible=!mobile && fall<.995 && scroll>1.62 && scroll<2
    figure.position.set(0, .48-fall*2.3, -1.3+fall*1.3)
    figure.rotation.x=-fall*1.1
    for(let i=0;i<limbs.length;i+=4) {
      const s=i===0?-1:1
      limbs[i]!.rotation.x=s*Math.sin(scroll*75)*.42+fall*1.3
      limbs[i]!.rotation.z=s*fall*.75
      limbs[i+1]!.rotation.x=.24+fall*.6
      limbs[i+2]!.rotation.x=-s*Math.sin(scroll*75)*.38
      limbs[i+3]!.rotation.x=fall*.65
    }
    if(!mobile || scroll<1.6 || scroll>2.1 || time-last<1/24) return
    last=time
    ctx.clearRect(0,0,256,256)
    const face=getAltarPortrait()
    ctx.save()
    ctx.translate(128,128)
    ctx.rotate(Math.sin(fall*Math.PI)*.22)
    ctx.scale(1,1-fall*.45)
    if(mobile && face) {
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(0,-12,53,76,0,0,Math.PI*2)
      ctx.clip()
      ctx.drawImage(face,-82,-94,164,164)
      ctx.restore()
    } else {
      const shade=ctx.createRadialGradient(-12,-42,2,0,-31,36)
      shade.addColorStop(0,'#92999a')
      shade.addColorStop(1,'#24282b')
      ctx.fillStyle=shade
      ctx.beginPath(); ctx.ellipse(0,-38,24,31,0,0,Math.PI*2); ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-15,-10); ctx.quadraticCurveTo(-55,-5,-54,30)
      ctx.lineTo(-40,66); ctx.lineTo(40,66); ctx.lineTo(54,30)
      ctx.quadraticCurveTo(55,-5,15,-10); ctx.closePath(); ctx.fill()
      ctx.fillStyle='#15191c'
      ctx.fillRect(-15,-41,10,3); ctx.fillRect(5,-41,10,3)
    }
    ctx.restore()
    texture.needsUpdate=true
  })
}

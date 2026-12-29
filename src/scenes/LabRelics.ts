import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { type Kit, type V } from '@/geometry/kit'
import { common } from '@/shaders/environment'

export function relicMetal(k: Kit, human=false) {
  return k.shader(common+`
    uniform float skin;
    void main(){
      vec3 N=normalize(n), V=normalize(cameraPosition-p);
      vec3 L=normalize(vec3(-.45,.78,1.));
      float grain=texture2D(rock,p.xy*3.7).g-.5;
      float diffuse=max(dot(N,L),0.);
      float rim=pow(1.-max(dot(N,V),0.),3.);
      float spec=pow(max(dot(N,normalize(L+V)),0.),mix(48.,24.,skin));
      vec3 tint=mix(vec3(.72,.48,.26),vec3(.65,.56,.48),skin);
      vec3 col=tint*(.15+.65*diffuse+grain*.035)+vec3(.8,.72,.62)*spec*.55+rim*.16;
      if(daylight>.5) col*=1.3;
      gl_FragColor=vec4(col,1.);
    }`,{skin:{value:Number(human)}})
}

// A continuous sculpted surface, sampled from smoothly blended volumes.
function bullSculpt(k: Kit) {
  return k.geometry('lab-bull', () => {
    const size = 56
    const mc = new MarchingCubes(size, k.surface(1, .78), false, false, 30000)
    mc.isolation = 0
    const volumes: [V, V][] = [
      [[0,.12,-.15],[.42,.57,.42]], [[0,.46,-.12],[.52,.34,.41]],
      [[0,.10,.16],[.27,.51,.32]], [[0,-.34,.32],[.40,.25,.35]],
      [[0,-.53,.24],[.33,.20,.29]], [[0,-.55,-.22],[.49,.35,.42]],
      ...[-1,1].flatMap((s): [V,V][] => [
        [[s*.34,.16,.17],[.21,.29,.26]],
        [[s*.32,.39,.26],[.24,.13,.21]],
        [[s*.43,.54,-.13],[.21,.21,.27]],
      ]),
    ]
    for (let z=0;z<size;z++) for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
      const px=x*2/size-1, py=y*2/size-1, pz=z*2/size-1
      let d=10
      for (const [c,r] of volumes) {
        const e=Math.hypot((px-c[0])/r[0],(py-c[1])/r[1],(pz-c[2])/r[2])-1
        const v=e*Math.min(...r), h=Math.max(.095-Math.abs(d-v),0)/.095
        d=Math.min(d,v)-h*h*.095/4
      }
      mc.field[x+y*size+z*size*size]=-d
    }
    mc.update()
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(mc.positionArray.slice(0,mc.count*3),3))
    g.setAttribute('normal',new T.BufferAttribute(mc.normalArray.slice(0,mc.count*3),3))
    // The shared world shader uses UVs for some materials.
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(mc.count*2),2))
    mc.geometry.dispose()
    return g
  })
}

function horn(k: Kit, parent: T.Group, side: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(side*.40,.55,-.18), new T.Vector3(side*.70,.58,-.20),
    new T.Vector3(side*.93,.81,-.25), new T.Vector3(side*.92,1.10,-.31),
    new T.Vector3(side*.76,1.29,-.32),
  ])
  const geo=new T.TubeGeometry(curve,32,1,12,false)
  const pos=geo.getAttribute('position')
  const v=new T.Vector3()
  for(let i=0;i<=32;i++) {
    const c=curve.getPointAt(i/32)
    const r=.155*Math.pow(1-i/32,.78)+.002
    for(let j=0;j<=12;j++) {
      const n=i*13+j
      v.fromBufferAttribute(pos,n).sub(c).multiplyScalar(r).add(c)
      pos.setXYZ(n,v.x,v.y,v.z)
    }
  }
  geo.computeVertexNormals()
  k.mesh(geo,material,[0,0,0],[1,1,1],parent)
}

function guardian(k: Kit, x: number) {
  const base=k.group([x,0,14.6])
  const stone=k.surface(0,.56), bronze=relicMetal(k), dark=k.surface(0,.19)
  k.box([0,.16,0],[1.42,.32,1.5],stone,base)
  k.box([0,.37,0],[1.22,.12,1.28],bronze,base)
  k.box([0,.65,0],[.94,.5,1],stone,base)
  const head=k.group([0,1.39,0],base)
  head.scale.setScalar(.91)
  head.rotation.y=x>0?-.27:.27
  k.mesh(bullSculpt(k),bronze,[0,0,0],[1,1,1],head)
  for(const s of [-1,1]) {
    horn(k,head,s,bronze)
    const ear=k.ball([s*.58,.31,-.16],[.28,.105,.17],bronze,head,20)
    ear.rotation.z=s*.3
    k.ball([s*.35,.30,.351],[.105,.061,.058],dark,head,20)
    k.ball([s*.35,.31,.391],[.049,.032,.027],k.surface(2,1),head,16)
    const nostril=k.ball([s*.23,-.32,.588],[.10,.067,.035],dark,head,20)
    nostril.rotation.z=s*.34
  }
}

export function labRelics(k: Kit) {
  guardian(k,-2.95)
  guardian(k,2.95)
}

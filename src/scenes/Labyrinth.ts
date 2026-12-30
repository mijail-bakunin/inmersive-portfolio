import { type Kit } from '@/geometry/kit'
import * as T from 'three'
import { passageLength, passagePoint } from '@/experience/labPath'
import { common } from '@/shaders/environment'
import { labApproach, labConcrete } from './LabApproach'
import { labRelics } from './LabRelics'
import { labAltar } from './LabAltar'
import { altarHall } from './AltarHall'
import { motion } from '@/experience/state'
import { labRain } from './LabRain'

// A thin inlay in the wet paving traces Ariadne's thread. Its geometry
// follows the actual corners of the maze without steering the visitor.
function bronzeInlay(k: Kit, parent: T.Group) {
  const thread = k.geometry('ariadne', () => {
    const points: T.Vector3[] = []
    const end = passageLength - 6
    for (let d = 13.8; d < end; d += 0.12) {
      const [x, z] = passagePoint(d / passageLength)
      points.push(new T.Vector3(x, 0.003, z))
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length, 0.013, 6, false)
  })
  const bronze = k.shader(
    common +
      `
    void main() {
      float shine=pow(max(dot(normalize(n),normalize(vec3(.15,.94,.32))),0.),11.);
      float worn=texture2D(rock,p.xz*1.75).r;
      vec3 color=vec3(.62,.45,.28)*(.4+worn)+vec3(.36,.33,.27)*shine;
      gl_FragColor=vec4(color,1.);
    }`,
  )
  k.mesh(thread, bronze, [0, 0, 0], [1, 1, 1], parent)
}

// The passage and the destination share one coordinate system during the take.
export function labyrinth(k: Kit) {
  k.sky()
  const origin: [number, number, number] = [0, 0, 36]
  const passage = k.group(origin)
  const stone = labConcrete(k, origin)
  labApproach(k, stone, passage)
  const rain = labRain(k)
  bronzeInlay(k, rain)
  const hall = altarHall(k)
  labRelics(k, hall)
  labAltar(k)
  k.ticks.push(() => {
    rain.visible = passage.visible = hall.visible = motion.scroll < 1.853
  })
}

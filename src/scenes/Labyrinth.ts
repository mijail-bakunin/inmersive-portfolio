import { type Kit } from '@/geometry/kit'
import { labApproach, labConcrete } from './LabApproach'
import { labRelics } from './LabRelics'
import { labAltar } from './LabAltar'
import { altarHall } from './AltarHall'
import { motion } from '@/experience/state'
import { labRain } from './LabRain'

// The passage and the destination share one coordinate system during the take.
export function labyrinth(k: Kit) {
  k.sky()
  const origin: [number, number, number] = [0, 0, 36]
  const passage = k.group(origin)
  const stone = labConcrete(k, origin)
  labApproach(k, stone, passage)
  const rain=labRain(k)
  const hall=altarHall(k)
  labRelics(k,hall)
  labAltar(k)
  k.ticks.push(()=>{
    rain.visible = passage.visible = hall.visible = motion.scroll < 1.853
  })
}

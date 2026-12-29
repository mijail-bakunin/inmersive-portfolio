import { type Kit } from '@/geometry/kit'
import { entrance } from './Entrance'
import { labApproach, labConcrete } from './LabApproach'
import { labRelics } from './LabRelics'
import { labAltar } from './LabAltar'

// The passage and the destination share one coordinate system during the take.
export function labyrinth(k: Kit) {
  entrance(k)
  const origin: [number, number, number] = [0, 0, 36]
  const passage = k.group(origin)
  const stone = labConcrete(k, origin)
  labApproach(k, stone, passage)
  labRelics(k)
  labAltar(k)
  const floor = k.plane([0, -.012, 52.5], 42, 51, stone)
  floor.rotation.x = -Math.PI / 2
}

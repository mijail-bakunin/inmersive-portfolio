// Rebuild the local anatomical mesh from the signed distance field.
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { MeshBasicMaterial } from 'three'
import { mkdir, writeFile } from 'node:fs/promises'
import { skullBounds, skullDistance } from '../src/geometry/skullShape.ts'

const low = process.argv.includes('--low')
const resolution = low ? 92 : 144
const material = new MeshBasicMaterial()
const volume = new MarchingCubes(resolution, material, false, false, 240000)
volume.isolation = 0
const { center, half } = skullBounds
for (let z = 0; z < resolution; z++) {
  const pz = center[2] + ((z * 2) / resolution - 1) * half[2]
  for (let y = 0; y < resolution; y++) {
    const py = center[1] + ((y * 2) / resolution - 1) * half[1]
    for (let x = 0; x < resolution; x++) {
      const px = center[0] + ((x * 2) / resolution - 1) * half[0]
      volume.field[x + resolution * (y + resolution * z)] = -skullDistance(px, py, pz)
    }
  }
}
volume.update()
const count = volume.count
if (count > 240000 * 3) throw new Error('Skull mesh exceeded its buffer')
const output = Buffer.alloc(8 + count * 12)
output.write('SKL1', 0)
output.writeUInt32LE(count, 4)
for (let i = 0; i < count; i++) {
  const j = i * 3,
    o = 8 + i * 12
  const normal = [
    volume.normalArray[j] / half[0],
    volume.normalArray[j + 1] / half[1],
    volume.normalArray[j + 2] / half[2],
  ]
  const length = Math.hypot(...normal) || 1
  for (let axis = 0; axis < 3; axis++) {
    const position = center[axis] + volume.positionArray[j + axis] * half[axis]
    output.writeInt16LE(Math.round(position * 16000), o + axis * 2)
    output.writeInt16LE(Math.round((normal[axis] / length) * 32767), o + 6 + axis * 2)
  }
}
await mkdir('public/generated', { recursive: true })
await writeFile('public/generated/skull' + (low ? '-low' : '') + '.bin', output)
volume.geometry.dispose()
material.dispose()
console.log(`Generated ${count / 3} triangles (${output.length} bytes)`)

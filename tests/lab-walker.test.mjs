import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advanceWalker, canStand, createWalker, look, walk } from '../src/experience/labWalker.ts'
import {
  gateZ,
  hallGate,
  handRest,
  passageLength,
  passagePoint,
  passageProgress,
  rimApproach,
  rimZ,
  routePosition,
} from '../src/experience/labPath.ts'
import { labyrinthPlan, cellSize } from '../src/experience/labyrinthLayout.ts'
import { compose, room, cinemaSpan } from '../src/experience/transition.ts'

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} should be close to ${expected}`)
}

test('the longer guided route is walkable both ways and agrees with the camera at every bend', () => {
  assert.ok(passageLength > 70)
  near(createWalker(hallGate).z, gateZ)
  near(createWalker(rimApproach).z, rimZ)
  const walker = createWalker(cinemaSpan)
  const pose = []
  for (const direction of [1, -1]) {
    for (let i = 1; i <= 1000; i++) {
      const t = direction === 1 ? i / 1000 : 1 - i / 1000
      const position = cinemaSpan + (rimApproach - cinemaSpan) * t
      const [x, z] = passagePoint(passageProgress(position))
      const dx = x - walker.x
      const dz = z - walker.z
      const step = Math.hypot(dx, dz)
      assert.ok(step > 0 && step < 0.1)
      look(walker, Math.atan2(-dx * direction, -dz * direction) - walker.yaw, 0)
      near(walk(walker, step * direction, 0), step)
      near(walker.p, position)
      assert.ok(canStand(walker.x, walker.z))
      compose(pose, room.labyrinth, position - 1, 0, 100)
      near(walker.x, pose[0])
      near(walker.z, pose[2])
      near(createWalker(position).yaw, pose[4])
    }
  }
})

test('movement and strafing follow the horizontal view, including after a quarter turn', () => {
  for (const sign of [-1, 1]) {
    const w = createWalker(0.91)
    const start = { ...w }
    walk(w, 1, sign * 0.5)
    near(w.z, start.z - 1)
    near(w.x, start.x + sign * 0.5)
    assert.ok(w.p > start.p)
    walk(w, -1, -sign * 0.5)
    near(w.p, start.p)
    // Three.js uses negative yaw for a right turn and positive pitch for up.
    look(w, (-sign * Math.PI) / 2, sign * 4)
    assert.ok(sign * w.pitch > 0 && Math.abs(w.pitch) < Math.PI / 2)
    walk(w, 1, 0.5)
    near(w.x, start.x + sign)
    near(w.z, start.z + sign * 0.5)
    walk(w, -1, -0.5)
    near(w.x, start.x)
    near(w.z, start.z)
    look(w, 4 * Math.PI, 0)
    near(w.yaw, (-sign * Math.PI) / 2)
  }
})

test('taking the left branch and stopping never snaps the camera back onto the guided route', () => {
  const w = createWalker(0.91)
  const forkZ = 36 + 3 * cellSize
  walk(w, w.z - forkZ, 0)
  look(w, Math.PI / 2, 0.25)
  walk(w, 3 * cellSize, 0)
  look(w, -Math.PI / 2, 0)
  walk(w, 2 * cellSize, 0)
  near(w.x, -3 * cellSize)
  near(w.z, forkZ - 2 * cellSize)
  const [guidedX] = passagePoint(passageProgress(w.p))
  assert.ok(Math.abs(guidedX - w.x) > 5)
  const before = { ...w }
  look(w, -0.37, 0.14)
  for (let i = 0; i < 60; i++) advanceWalker(w, 0, 0, 1 / 60, 0)
  near(w.x, before.x)
  near(w.z, before.z)
  near(w.p, before.p)
  near(w.yaw, before.yaw - 0.37)
  near(w.pitch, before.pitch + 0.14)
})

test('all cell centres, entry piers, columns, basin and outer bounds match the collision map', () => {
  labyrinthPlan.forEach((row, i) => {
    for (const [j, cell] of [...row].entries()) {
      assert.equal(
        canStand((j - 6) * cellSize, 36 + (6 - i) * cellSize),
        cell === '.',
        `cell ${i},${j}`,
      )
    }
  })
  for (const sign of [-1, 1]) {
    assert.equal(canStand(sign * 2.65, 54.8), false)
    assert.equal(canStand(sign * 5.35, 12.1), false)
    assert.equal(canStand(sign * 5.35, 17.1), false)
    assert.equal(canStand(sign * 3, 15), true)
    assert.equal(canStand(sign * 8, 15), false)
  }
  assert.equal(canStand(0, 15), false)
  assert.equal(canStand(0, rimZ), true)
  assert.equal(canStand(0, 9.9), false)
  assert.equal(canStand(0, 69), false)
})

test('long steps cannot tunnel through walls and diagonal input slides along them', () => {
  const w = createWalker(routePosition(0, 49))
  walk(w, 0, 15)
  assert.ok(w.x > 0.98 && w.x < cellSize / 2)
  const x = w.x
  const travelled = w.travelled
  near(walk(w, 0, 15), 0)
  near(w.travelled, travelled)
  walk(w, 2, 5)
  near(w.z, 47)
  assert.ok(Math.abs(w.x - x) < 0.07 && canStand(w.x, w.z))
  walk(w, 0, -1)
  assert.ok(w.x < 0.1)
  const hall = createWalker(hallGate)
  walk(hall, 9, 0)
  assert.ok(hall.z > 17 && hall.z < rimZ && canStand(hall.x, hall.z))
})

test('coasting up to the altar or looking away cannot start the reach', () => {
  const w = createWalker(rimApproach)
  advanceWalker(w, 1, 0, 0.05, 0)
  assert.ok(w.z < rimZ)
  assert.equal(w.reach, false)
  look(w, Math.PI / 2, 0)
  advanceWalker(w, 1, 0, 0.05, 1)
  assert.equal(w.reach, false)
  look(w, -Math.PI / 2, 0)
  advanceWalker(w, 1, 0, 0.05, 1)
  assert.equal(w.reach, true)
  near(w.p, rimApproach)
})

test('the hand settles, waits for deliberate forward input, then the dive can reverse into free walking', () => {
  const w = createWalker(rimApproach)
  advanceWalker(w, 1, 0, 0.05, 1)
  const atRim = { ...w }
  for (let i = 0; i < 60; i++) advanceWalker(w, 0, 0, 0.05, 0)
  near(w.p, handRest)
  near(w.weight, 0)
  near(w.bob, 0)
  for (let i = 0; i < 14; i++) advanceWalker(w, 1, 0, 0.05, 1)
  near(w.p, handRest)
  for (let i = 0; i < 12; i++) advanceWalker(w, 1, 0, 0.05, 1)
  assert.ok(w.p > handRest && w.p < room.entrance)
  const midDive = w.p
  advanceWalker(w, 1, 0, 0.05, 0)
  near(w.p, midDive)
  for (let i = 0; i < 60; i++) advanceWalker(w, 1, 0, 0.05, 1)
  near(w.p, room.entrance)
  for (let i = 0; i < 80 && w.reach; i++) {
    const p = w.p
    advanceWalker(w, -1, 0, 0.05, -1)
    assert.ok(w.p < p)
  }
  assert.equal(w.reach, false)
  near(w.weight, 1)
  near(w.x, atRim.x)
  near(w.z, atRim.z)
  near(w.yaw, atRim.yaw)
  advanceWalker(w, -2, 0, 0.1, -1)
  assert.ok(w.z > atRim.z && w.p < rimApproach)
})

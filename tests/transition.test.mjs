import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  transition,
  stops,
  compose,
  shots,
  landing,
  gate,
  room,
  lastStop,
  positionFromProgress,
  progressFromPosition,
} from '../src/experience/transition.ts'

test('six stable compositions and reversible seams', () => {
  for (const i of stops) {
    const { active, energy } = transition(i)
    assert.equal(active, i)
    assert.ok(energy < 1e-6)
  }
  for (let i = 0; i < lastStop; i++) {
    let previous = 0
    for (let j = 0; j <= 100; j++) {
      const a = transition(i + j / 100)
      const b = transition(i + j / 100, true)
      assert.ok(a.index + a.blend >= previous - 1e-8)
      assert.ok([0, 1].includes(b.blend))
      previous = a.index + a.blend
    }
  }
})
test('the maze and city have dedicated scroll space and progress maps both ways', () => {
  const standard = progressFromPosition(3) - progressFromPosition(2)
  assert.ok(progressFromPosition(1) > 2.5 * standard)
  assert.ok(progressFromPosition(2) - progressFromPosition(1) > 10 * standard)
  for (let p = 0; p <= lastStop; p += 0.025)
    assert.ok(Math.abs(positionFromProgress(progressFromPosition(p)) - p) < 1e-7)
  assert.equal(transition(0.72).energy, 0)
  assert.equal(transition(0.72).active, room.city)
  assert.equal(landing(0.72, 1), 0.72)
})
test('the automatic take ends on the configured camera and cannot move the scroll', () => {
  for (const scene of stops) {
    const pose = []
    const shot = shots[scene]
    if (scene === room.labyrinth) continue
    assert.equal(compose(pose, scene, 0, 0, 0), 1)
    if (scene !== room.city && scene !== room.entrance) assert.notDeepEqual(pose, shot.base)
    assert.equal(compose(pose, scene, 0, 0, shot.duration), 0)
    assert.deepEqual(pose, shot.base)
    assert.equal(compose(pose, scene, 0, 0, 100), 0)
    assert.deepEqual(pose, shot.base)
  }
})
test('each room has internal motion before a second room is visible', () => {
  for (const scene of stops) {
    const dir = scene === lastStop ? -1 : 1
    const p = scene + 0.24 * dir
    assert.equal(transition(p).energy, 0)
    assert.equal(transition(p).active, scene)
    const pose = []
    compose(pose, scene, 0.24 * dir, 0, 100)
    assert.ok(Math.hypot(...pose.slice(0, 3).map((x, i) => x - shots[scene].base[i])) > 0.6)
  }
})
test('the opening crosses the skyline, descends and faces the maze', () => {
  const start = [],
    middle = [],
    end = []
  compose(start, room.city, 0, 0, 100)
  compose(middle, room.city, 0.78 * 0.53125, 0, 100)
  compose(end, room.city, 0.78, 0, 100)
  assert.ok(middle[0] < start[0] - 15 && middle[3] < -1)
  assert.ok(end[1] < middle[1] - 15 && Math.abs(end[3]) < 0.1)
  assert.equal(transition(0.95).active, room.labyrinth)
})
test('forward and reverse gestures settle at the joins', () => {
  for (let i = 2; i < lastStop; i++) {
    assert.equal(landing(i + gate - 0.01, 1), i + gate - 0.01)
    assert.equal(landing(i + 0.32, 1), i + 1)
    assert.equal(landing(i + 0.68, -1), i)
    assert.equal(landing(i + 0.79, -1), i + 0.79)
  }
  for (const p of [0.79, 0.9, 1, 1.32, 1.68, 1.99]) {
    assert.equal(landing(p, 1), p)
    assert.equal(landing(p, -1), p)
  }
})
test('finite, continuous rig positions for wide, tablet and narrow views', () => {
  for (const i of stops)
    for (const phone of [0, 0.5, 1]) {
      if (i === room.city || i === room.labyrinth || i === room.entrance) continue
      const pose = [],
        previous = []
      for (let j = -70; j <= 70; j++) {
        compose(pose, i, j / 100, phone, 1)
        assert.ok(pose.every(Number.isFinite))
        assert.ok(pose[1] > 0 && pose[2] > 3 && pose[5] > 28 && pose[5] < 75)
        if (j > -70)
          assert.ok(
            pose.every(
              (x, c) =>
                Math.abs(x - previous[c]) <
                (i === room.city
                  ? c === 5
                    ? 3
                    : c === 3 || c === 4
                      ? 0.3
                      : 2
                  : i === room.machine && c === 2
                    ? 0.71
                    : 0.33),
            ),
          )
        previous.splice(0, 6, ...pose)
      }
    }
})
test('scroll bounce stays valid and reduced motion skips the seam', () => {
  for (const input of [-3, -0.2, 0, 0.43, 0.9, 1.5, 2.39, 3.6, 5, 5.8]) {
    const value = transition(input, true)
    assert.ok(stops.includes(value.active))
    assert.equal(value.active, value.index + value.blend)
    assert.equal(value.energy, 0)
  }
})

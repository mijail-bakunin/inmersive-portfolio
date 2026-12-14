import { test } from 'node:test'
import assert from 'node:assert/strict'
import { transition, stops } from '../src/experience/transition.ts'
test('five stable compositions', () => {
  for (const i of stops) {
    const { active, energy } = transition(i)
    assert.equal(active, i)
    assert.ok(energy < 1e-6)
  }
})
test('all four sweeps are reversible and meet at their centers', () => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j <= 100; j++) {
      const a = transition(i + j / 100),
        b = transition(i + 1 - j / 100)
      assert.ok(Math.abs(a.index + a.blend + b.index + b.blend - 2 * i - 1) < 1e-6)
      assert.ok([0, 1].includes(transition(i + j / 100, true).blend))
    }
})

import { compose, shots, landing, gate } from '../src/experience/transition.ts'
test('the automatic take ends on the configured camera and cannot move the scroll', () => {
  for (const scene of stops) {
    const pose = []
    const shot = shots[scene]
    assert.equal(compose(pose, scene, 0, 0, 0), 1)
    assert.notDeepEqual(pose, shot.base)
    assert.equal(compose(pose, scene, 0, 0, shot.duration), 0)
    assert.deepEqual(pose, shot.base)
    assert.equal(compose(pose, scene, 0, 0, 100), 0)
    assert.deepEqual(pose, shot.base)
  }
})
test('each room has internal motion before a second room is visible', () => {
  for (const scene of stops) {
    const dir = scene === 4 ? -1 : 1
    const p = scene + 0.24 * dir
    assert.equal(transition(p).energy, 0)
    assert.equal(transition(p).active, scene)
    const pose = []
    compose(pose, scene, 0.24 * dir, 0, 100)
    assert.ok(Math.hypot(...pose.slice(0, 3).map((x, i) => x - shots[scene].base[i])) > 0.6)
  }
})
test('forward and reverse gestures keep short moves and settle only at the join', () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(landing(i + gate - 0.01, 1), i + gate - 0.01)
    assert.equal(landing(i + 0.32, 1), i + 1)
    assert.equal(landing(i + 0.68, -1), i)
    assert.equal(landing(i + 0.79, -1), i + 0.79)
  }
})
test('finite, continuous rig positions for wide, tablet and narrow views', () => {
  for (const i of stops)
    for (const phone of [0, 0.5, 1]) {
      const pose = [],
        previous = []
      for (let j = -70; j <= 70; j++) {
        compose(pose, i, j / 100, phone, 1)
        assert.ok(pose.every(Number.isFinite))
        assert.ok(pose[1] > 0 && pose[2] > 3 && pose[5] > 28 && pose[5] < 75)
        if (j > -70)
          assert.ok(
            pose.every((x, c) => Math.abs(x - previous[c]) < (i === 3 && c === 2 ? 0.71 : 0.33)),
          )
        previous.splice(0, 6, ...pose)
      }
    }
})
test('scroll bounce stays on valid rooms and reduced motion skips the seam', () => {
  for (const input of [-3, -0.2, 0, 0.43, 1.5, 2.39, 3.6, 4, 4.8]) {
    const value = transition(input, true)
    assert.ok(stops.includes(value.active))
    assert.equal(value.active, value.index + value.blend)
    assert.equal(value.energy, 0)
  }
})

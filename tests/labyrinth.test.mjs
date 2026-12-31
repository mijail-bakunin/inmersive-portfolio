import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passageHeading, passagePoint } from '../src/experience/labPath.ts'
import { compose, room } from '../src/experience/transition.ts'

test('the passage shares its endpoint poses with the city and entrance', () => {
  for (const mobile of [0, 0.5, 1]) {
    const city = [],
      start = [],
      end = [],
      entrance = []
    compose(city, room.city, 0.78, mobile, 100)
    compose(start, room.labyrinth, -0.22, mobile, 100)
    compose(end, room.labyrinth, 1, mobile, 100)
    compose(entrance, room.entrance, 0, mobile, 100)
    const mapped = [city[0] + 22, city[1], city[2] + 59.2, city[3], city[4], city[5]]
    for (let i = 0; i < 6; i++) assert.ok(Math.abs(start[i] - mapped[i]) < 1e-8)
    for (let i = 0; i < 6; i++) assert.ok(Math.abs(end[i] - entrance[i]) < 1e-8)
  }
})

test('both renderers use the same camera throughout each overlap', () => {
  for (const t of [0.79, 0.85, 0.9, 0.95, 1]) {
    const city = [],
      lab = []
    compose(city, room.city, t, 1, 100)
    compose(lab, room.labyrinth, t - 1, 1, 100)
    city[0] += 22
    city[2] += 59.2
    for (let i = 0; i < 6; i++) assert.ok(Math.abs(city[i] - lab[i]) < 1e-8)
  }
  for (const t of [0.285, 0.4, 0.5, 0.6, 0.715]) {
    const lab = [],
      entrance = []
    compose(lab, room.labyrinth, t, 1, 100)
    compose(entrance, room.entrance, t - 1, 1, 100)
    for (let i = 0; i < 6; i++) assert.ok(Math.abs(lab[i] - entrance[i]) < 1e-8)
  }
})

test('the camera path is finite and continuous in both directions', () => {
  assert.deepEqual(passagePoint(0), [0, 68.6])
  assert.deepEqual(passagePoint(1), [0, 12])
  let previous = passagePoint(0)
  let heading = passageHeading(0)
  for (let i = 1; i <= 1000; i++) {
    const next = passagePoint(i / 1000)
    assert.ok(next.every(Number.isFinite))
    assert.ok(Math.hypot(next[0] - previous[0], next[1] - previous[1]) < 0.3)
    assert.deepEqual(next, passagePoint(i / 1000))
    const angle = passageHeading(i / 1000)
    assert.ok(Math.abs(angle - heading) < 0.3)
    heading = angle
    previous = next
  }
})

test('the camera advances smoothly through the shared passage', () => {
  let previous = []
  for (let i = 0; i <= 10000; i++) {
    const pose = []
    compose(pose, room.labyrinth, -0.22 + (i / 10000) * 1.22, 1, 100)
    assert.ok(pose.every(Number.isFinite))
    if (i) assert.ok(pose.every((v, c) => Math.abs(v - previous[c]) < 0.1))
    previous = pose
  }
})

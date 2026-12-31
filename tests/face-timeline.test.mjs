import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FaceTimeline } from '../src/experience/faceTimeline.ts'

test('marble waits for a hold, reaches bone at two seconds and clears at 3.5 seconds', () => {
  const face = new FaceTimeline()
  assert.equal(face.amount, 0)
  assert.equal(face.update(false, 5000, false), 0)
  assert.equal(face.update(true, 6000, false), 0.055)
  for (let elapsed = 20; elapsed <= 3500; elapsed += 20) {
    const previous = face.amount
    const amount = face.update(true, 6000 + elapsed, false)
    assert.ok(amount >= previous && amount <= 1)
    if (elapsed === 2000) assert.equal(amount, 0.77)
  }
  assert.equal(face.amount, 1)
  face.update(false, 9600, false)
  assert.equal(face.update(false, 10600, false), 0)
})

test('a stalled frame cannot skip skin, muscles, bone or dust', () => {
  const face = new FaceTimeline()
  face.update(true, 100, false)
  const frames = [5000, 5020, 5040, 5060, 5080].map((now) => face.update(true, now, false))
  assert.deepEqual(frames, [0.22, 0.44, 0.77, 0.94, 1])
})

test('pressing again during reconstruction resumes from the visible layer', () => {
  const face = new FaceTimeline()
  for (let now = 100; now <= 2100; now += 20) face.update(true, now, false)
  const bone = face.amount
  face.update(false, 2120, false)
  const returning = face.update(false, 2300, false)
  assert.ok(returning > 0 && returning < bone)
  const resumed = face.update(true, 2320, false)
  assert.ok(resumed >= returning && resumed < bone)
  for (let now = 2340; now <= 2820; now += 20) face.update(true, now, false)
  assert.ok(face.amount > resumed)
})

test('reduced motion shows only the still layers while held', () => {
  const face = new FaceTimeline()
  assert.equal(face.update(false, 5000, true), 0)
  const layers = []
  for (let now = 5100; now <= 8600; now += 20) {
    const amount = face.update(true, now, true)
    if (amount !== layers.at(-1)) layers.push(amount)
  }
  assert.deepEqual(layers, [0.22, 0.44, 0.77, 1])
  face.update(false, 8700, true)
  assert.equal(face.update(false, 9700, true), 0)
})

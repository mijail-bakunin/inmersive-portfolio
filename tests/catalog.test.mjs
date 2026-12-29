import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalog, initialLocale, locales } from '../src/config/site.ts'
import { compose, room, stops } from '../src/experience/transition.ts'
import { cycleLength, hz, stepTime, phrase } from '../src/audio/score.ts'

test('all locale dictionaries match the English schema, down to panel order and leaf types', () => {
  const compare = (reference, actual, path) => {
    assert.equal(typeof actual, typeof reference, path)
    if (typeof reference === 'object') {
      assert.deepEqual(Object.keys(actual).sort(), Object.keys(reference).sort(), path)
      for (const key in reference) compare(reference[key], actual[key], path + '.' + key)
    } else if (typeof actual === 'string') assert.ok(actual.trim(), path)
  }
  assert.equal(initialLocale, 'en')
  assert.ok(locales.includes('es'))
  for (const locale of locales) {
    compare(catalog.en, catalog[locale], locale)
    assert.equal(catalog[locale].scenes.length, stops.length)
    assert.equal(catalog[locale].projects.length, 3)
  }
})

test('the camera travels the length of the industrial aisle in both layouts', () => {
  for (const mobile of [0, 1]) {
    const pose = []
    let prev = Infinity
    for (let frame = -50; frame <= 50; frame++) {
      compose(pose, room.machine, frame / 100, mobile, 10)
      assert.ok(pose[2] < prev)
      prev = pose[2]
      if (frame === -50) assert.ok(pose[2] > 50)
      if (frame === 50) assert.ok(pose[2] < 12)
      assert.ok(pose[1] < 6.8)
    }
  }
})
test('score has a repeating sixteen-bar structure with melody, chords and independent pulses', () => {
  assert.equal(hz(69), 440)
  assert.equal(cycleLength, 256)
  assert.ok(cycleLength * stepTime > 53 && cycleLength * stepTime < 54)
  const lead = new Set()
  let pads = 0,
    pulses = 0
  for (let i = 0; i < cycleLength; i++) {
    const v = phrase(i)
    assert.deepEqual(v, phrase(i + cycleLength))
    if (v.chord) {
      pads++
      assert.equal(v.chord.length, 4)
    }
    if (v.kick) pulses++
    if (v.lead) lead.add(v.lead)
  }
  assert.equal(pads, 8)
  assert.equal(pulses, 16)
  assert.ok(lead.size >= 8)
})

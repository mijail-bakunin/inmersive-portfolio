import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labyrinthPlan, canStand, moveInLab, startZ, altarZ, labDirection } from '../src/experience/labyrinthLayout.ts'

test('all corridors connect the entrance to the altar', () => {
  const queue = [[6, 0]], seen = new Set()
  while (queue.length) {
    const [x, y] = queue.pop(), key = x + ',' + y
    if (seen.has(key) || labyrinthPlan[y]?.[x] !== '.') continue
    seen.add(key)
    queue.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1])
  }
  assert.ok(seen.has('6,12'))
  assert.equal(seen.size, labyrinthPlan.join('').split('.').length - 1)
  assert.ok(canStand(0, startZ))
  assert.ok(canStand(0, altarZ + 2.6))
})

test('swept movement cannot cross walls, altar or outer boundaries', () => {
  const [x, z] = moveInLab(0, startZ, 12, 0)
  assert.ok(x < 3.4)
  assert.equal(z, startZ)
  const [ax, az] = moveInLab(0, altarZ + 3, 0, -10)
  assert.ok(Math.hypot(ax, az - altarZ) > 2.32)
  assert.ok(canStand(ax, az))
})

test('still-view guidance points toward the chamber and responds to heading', () => {
  assert.equal(labDirection(0, startZ, 0), 'forward')
  assert.equal(labDirection(0, startZ, Math.PI / 2), 'right')
  assert.equal(labDirection(0, startZ, -Math.PI / 2), 'left')
  assert.equal(labDirection(0, altarZ + 3, 0), 'forward')
})

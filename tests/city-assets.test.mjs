import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { cityAssetManifest } from '../src/scene/assets.js'

test('city asset manifest resolves every local image', async () => {
  const paths = Object.values(cityAssetManifest).map(([file]) => file)
  assert.equal(new Set(paths).size, paths.length)
  await Promise.all(paths.map((file) => access(new URL('../public/textures/' + file, import.meta.url))))
  for (const key of [
    'concrete',
    'relief',
    'ducts',
    'asphalt',
    'graffiti',
    'signs',
    'geisha',
    'hud',
    'skyline',
    'aircraft',
    'crowd',
  ]) {
    assert.equal(cityAssetManifest[key]?.[1], true, key + ' must use sRGB')
  }
  for (const key of [
    'concreteNormal',
    'concreteRough',
    'reliefNormal',
    'ductNormal',
    'asphaltNormal',
    'asphaltRough',
  ]) {
    assert.equal(cityAssetManifest[key]?.[1], false, key + ' must use linear data')
  }
})

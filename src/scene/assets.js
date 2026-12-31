import * as THREE from 'three'

// The source names are descriptive aliases for the supplied illustrations.
// Generated maps and cutouts are reproduced by scripts/prepare-city-contract.mjs.
export const cityAssetManifest = {
  concrete: ['wet-concrete.jpeg', true],
  relief: ['bauhaus-relief.jpeg', true],
  ducts: ['oxidized-ducts.jpeg', true],
  asphalt: ['wet-asphalt.jpeg', true],
  graffiti: ['street-graffiti.jpeg', true],
  signs: ['neon-signs.jpeg', true],
  geisha: ['geisha.jpeg', true],
  hud: ['hud.jpeg', true],
  skyline: ['city-scale.jpeg', true],
  aircraft: ['aircraft-scale.jpeg', true],
  crowd: ['street-scale.jpeg', true],
  concreteNormal: ['derived/concrete-normal.webp', false],
  concreteRough: ['derived/concrete-rough.webp', false],
  reliefNormal: ['derived/relief-normal.webp', false],
  ductNormal: ['derived/ducts-normal.webp', false],
  asphaltColor: ['derived/asphalt-color.webp', true],
  asphaltNormal: ['derived/asphalt-normal.webp', false],
  asphaltRough: ['derived/asphalt-rough.webp', false],
  graffitiDecal: ['derived/graffiti.webp', true],
  sign0: ['derived/sign-0.webp', true],
  sign1: ['derived/sign-1.webp', true],
  sign2: ['derived/sign-2.webp', true],
  sign3: ['derived/sign-3.webp', true],
  geishaCutout: ['derived/geisha.webp', true],
  hudRing: ['derived/hud-ring.webp', true],
  ship0: ['derived/ship-0.webp', true],
  ship1: ['derived/ship-1.webp', true],
  person0: ['derived/person-0.webp', true],
  person1: ['derived/person-1.webp', true],
  person2: ['derived/person-2.webp', true],
  facade0Color: ['derived/facade-0-color.webp', true],
  facade0Normal: ['derived/facade-0-normal.webp', false],
  facade0Roughness: ['derived/facade-0-roughness.webp', false],
  facade0Emissive: ['derived/facade-0-emissive.webp', true],
  facade1Color: ['derived/facade-1-color.webp', true],
  facade1Normal: ['derived/facade-1-normal.webp', false],
  facade1Roughness: ['derived/facade-1-roughness.webp', false],
  facade1Emissive: ['derived/facade-1-emissive.webp', true],
  facade2Color: ['derived/facade-2-color.webp', true],
  facade2Normal: ['derived/facade-2-normal.webp', false],
  facade2Roughness: ['derived/facade-2-roughness.webp', false],
  facade2Emissive: ['derived/facade-2-emissive.webp', true],
}

function temporarySurface(data) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const pixels = ctx.createImageData(32, 32)
  const normal = !data
  for (let i = 0; i < 32 * 32; i++) {
    const n = ((i * 73 + (i >> 5) * 19) % 23) - 11
    pixels.data.set(normal ? [128, 128, 255, 255] : [53 + n, 62 + n, 68 + n, 255], i * 4)
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

/** Preload once per city kit. TextureLoader replaces the temporary image on success. */
export function loadCityAssets(track, maxAnisotropy, onSettled) {
  let remaining = Object.keys(cityAssetManifest).length
  const settle = () => {
    if (--remaining === 0) onSettled?.()
  }
  const loader = new THREE.TextureLoader()
  const entries = Object.entries(cityAssetManifest).map(([key, [file, color]]) => {
    const url = '/textures/' + file
    const texture = loader.load(url, settle, undefined, () => {
      console.warn('[City assets] No se pudo cargar ' + url + '. Se usa una superficie temporal.')
      texture.image = temporarySurface(color)
      texture.needsUpdate = true
      settle()
    })
    texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    texture.anisotropy = Math.max(1, maxAnisotropy)
    track(texture)
    return [key, texture]
  })
  return Object.fromEntries(entries)
}

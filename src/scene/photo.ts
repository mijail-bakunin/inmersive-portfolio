import * as T from 'three'
import { type Kit } from '@/geometry/kit'
import { type CityAssets } from './assets.js'

type Crop = readonly [number, number, number, number]
const crops = new WeakMap<Kit, Map<string, T.Texture>>()
export function photoCrop(k: Kit, source: T.Texture, [x, y, w, h]: Crop) {
  let cache = crops.get(k)
  if (!cache) {
    cache = new Map()
    crops.set(k, cache)
  }
  const key = source.uuid + '/' + [x, y, w, h].join('/')
  let map = cache.get(key)
  if (!map) {
    map = k.trackTexture(source.clone())
    map.offset.set(x / 1344, 1 - (y + h) / 756)
    map.repeat.set(w / 1344, h / 756)
    map.needsUpdate = true
    cache.set(key, map)
  }
  return map
}
const signCrops: Crop[] = [
  [235, 63, 130, 624],
  [560, 165, 197, 193],
  [781, 294, 258, 195],
  [1118, 188, 70, 226],
]
export function citySignMaterials(k: Kit, a: CityAssets) {
  return signCrops.map((box, i) => {
    const mask = [a.sign0, a.sign1, a.sign2, a.sign3][i]!
    return new T.MeshStandardMaterial({
      map: photoCrop(k, a.signs, box),
      emissiveMap: mask,
      emissive: 0xffffff,
      emissiveIntensity: 2.1,
      roughness: 0.38,
      metalness: 0.12,
    })
  })
}
// Keep the supplied photograph's color and use the traced cutout only for coverage.
export function photoCutout(mat: T.MeshBasicMaterial | T.MeshStandardMaterial, mask: T.Texture) {
  const previous = mat.onBeforeCompile
  mat.onBeforeCompile = (shader, renderer) => {
    previous.call(mat, shader, renderer)
    shader.uniforms.cityMask = { value: mask }
    shader.vertexShader = 'varying vec2 cityMaskUv;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\ncityMaskUv = uv;',
    )
    shader.fragmentShader =
      'uniform sampler2D cityMask; varying vec2 cityMaskUv;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'vec4 cityPixel = texture2D(map, vMapUv);\ncityPixel.a = texture2D(cityMask, cityMaskUv).a;\ndiffuseColor *= cityPixel;',
    )
  }
  mat.customProgramCacheKey = () => 'city-photo-cutout'
  return mat
}

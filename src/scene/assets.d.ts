import type { Texture } from 'three'

export type CityAssetName =
  | 'concrete' | 'relief' | 'ducts' | 'asphalt' | 'graffiti' | 'signs' | 'geisha' | 'hud'
  | 'skyline' | 'aircraft' | 'crowd' | 'concreteNormal' | 'concreteRough' | 'reliefNormal'
  | 'ductNormal' | 'asphaltColor' | 'asphaltNormal' | 'asphaltRough' | 'graffitiDecal'
  | 'sign0' | 'sign1' | 'sign2' | 'sign3' | 'geishaCutout' | 'hudRing'
  | 'ship0' | 'ship1' | 'person0' | 'person1' | 'person2'
export type CityAssets = Record<CityAssetName, Texture>
export const cityAssetManifest: Record<CityAssetName, [string, boolean]>
export function loadCityAssets(track: (texture: Texture) => void, maxAnisotropy: number): CityAssets


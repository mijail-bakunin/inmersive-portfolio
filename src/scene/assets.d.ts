import type { Texture } from 'three'

export type CityAssetName =
  | 'concrete' | 'relief' | 'ducts' | 'asphalt' | 'graffiti' | 'signs' | 'geisha' | 'hud'
  | 'skyline' | 'aircraft' | 'crowd' | 'concreteNormal' | 'concreteRough' | 'reliefNormal'
  | 'ductNormal' | 'asphaltColor' | 'asphaltNormal' | 'asphaltRough' | 'graffitiDecal'
  | 'sign0' | 'sign1' | 'sign2' | 'sign3' | 'geishaCutout' | 'hudRing'
  | 'ship0' | 'ship1' | 'person0' | 'person1' | 'person2'
  | 'facade0Color'
  | 'facade0Normal'
  | 'facade0Roughness'
  | 'facade0Emissive'
  | 'facade1Color'
  | 'facade1Normal'
  | 'facade1Roughness'
  | 'facade1Emissive'
  | 'facade2Color'
  | 'facade2Normal'
  | 'facade2Roughness'
  | 'facade2Emissive'
export type CityAssets = Record<CityAssetName, Texture>
export const cityAssetManifest: Record<CityAssetName, [string, boolean]>
export function loadCityAssets(track: (texture: Texture) => void, maxAnisotropy: number, onSettled?: () => void): CityAssets


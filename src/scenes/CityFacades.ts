import * as T from 'three'
import { type CityAssets } from '@/scene/assets.js'

export function cityFacadeMaterial(assets: CityAssets, style: number) {
  const maps = [
    [assets.facade0Color, assets.facade0Normal, assets.facade0Roughness, assets.facade0Emissive],
    [assets.facade1Color, assets.facade1Normal, assets.facade1Roughness, assets.facade1Emissive],
    [assets.facade2Color, assets.facade2Normal, assets.facade2Roughness, assets.facade2Emissive],
  ][style]!
  for (const map of maps) map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  const mat = new T.MeshStandardMaterial({
    map: maps[0],
    normalMap: maps[1],
    roughnessMap: maps[2],
    emissiveMap: maps[3],
    emissive: 0xffffff,
    emissiveIntensity: 0.52,
    normalScale: new T.Vector2(0.65, 0.65),
    roughness: 0.91,
    metalness: 0.1,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying float cityRoof;\n' + shader.vertexShader
    shader.fragmentShader = 'varying float cityRoof;\n' + shader.fragmentShader
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      cityRoof = abs(normal.y);
      vec3 dims = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec2 tile = vec2(abs(normal.x)>.5?dims.z:dims.x, dims.y) / vec2(5.5, 9.);
      vec2 shift = vec2(fract(instanceMatrix[3].x*.137), fract(instanceMatrix[3].z*.083));
      #ifdef USE_MAP
        vMapUv = uv * tile + shift;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = uv * tile + shift;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = uv * tile + shift;
      #endif
      #ifdef USE_EMISSIVEMAP
        vEmissiveMapUv = uv * tile + shift;
      #endif
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      if (cityRoof > .5) diffuseColor.rgb = vec3(.105, .119, .13);
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= 1. - cityRoof;
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.42,.48,.53) * (1. - cityRoof);
    `,
    )
  }
  mat.customProgramCacheKey = () => 'city-photo-facade-v1'
  return mat
}

export function cityReliefMaterial(assets: CityAssets) {
  return new T.MeshStandardMaterial({
    map: assets.relief,
    normalMap: assets.reliefNormal,
    normalScale: new T.Vector2(0.8, 0.8),
    roughness: 0.74,
    metalness: 0.06,
  })
}

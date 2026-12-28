import * as T from 'three'
import { type Kit } from '@/geometry/kit'

// The source images are supplied by the user. Separate maps preserve their
// surface detail while the buildings remain actual moving 3D volumes.
export function cityFacadeMaterial(k: Kit, style: number) {
  const loader = new T.TextureLoader()
  function load(suffix: string, color = false) {
    const texture = k.trackTexture(loader.load('/images/city/facade-' + style + '-' + suffix + '.webp'))
    texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping
    texture.anisotropy = 4
    if (color) texture.colorSpace = T.SRGBColorSpace
    return texture
  }
  const mat = new T.MeshStandardMaterial({
    map: load('color', true), normalMap: load('normal'), roughnessMap: load('roughness'),
    emissiveMap: load('emissive', true), emissive: 0xffffff, emissiveIntensity: .52,
    normalScale: new T.Vector2(.65, .65), roughness: .91, metalness: .1,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying float cityRoof;\n' + shader.vertexShader
    shader.fragmentShader = 'varying float cityRoof;\n' + shader.fragmentShader
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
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
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (cityRoof > .5) diffuseColor.rgb = vec3(.105, .119, .13);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= 1. - cityRoof;
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.15,.18,.21) * (1. - cityRoof);
    `)
  }
  mat.customProgramCacheKey = () => 'city-photo-facade-v1'
  return mat
}

export function cityReliefMaterial(k: Kit) {
  const loader = new T.TextureLoader()
  const map = k.trackTexture(loader.load('/images/city/relief-color.webp'))
  const normalMap = k.trackTexture(loader.load('/images/city/relief-normal.webp'))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = normalMap.anisotropy = 4
  return new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(.8,.8), roughness: .88, metalness: .06 })
}


import * as T from 'three'
import { type Kit } from '@/geometry/kit'
import { type CityAssets } from '@/scene/assets.js'

export function cityMaterials(k: Kit, assets: CityAssets) {
  const concrete = assets.concrete,
    relief = assets.concreteNormal
  const pavement = assets.asphaltColor,
    roughness = assets.asphaltRough,
    normal = assets.asphaltNormal
  for (const tex of [concrete, relief, assets.concreteRough])
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
  for (const tex of [pavement, roughness, normal]) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(18.75, 30.26)
  }

  // World-space projection preserves the size of the formwork on large and small blocks.
  function concreteDetail(mat: T.MeshStandardMaterial) {
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey.bind(mat)
    const oldKey = key()
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.uniforms.cityConcrete = { value: concrete }
      shader.uniforms.cityRelief = { value: relief }
      shader.uniforms.cityRough = { value: assets.concreteRough }
      shader.vertexShader = 'varying vec3 cityP; varying vec3 cityN;\n' + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 cityLocal = vec4(position, 1.);
        vec3 cityNormal = normal;
        #ifdef USE_INSTANCING
          cityLocal = instanceMatrix * cityLocal;
          cityNormal = mat3(instanceMatrix) * cityNormal;
        #endif
        cityP = (modelMatrix * cityLocal).xyz;
        cityN = normalize(mat3(modelMatrix) * cityNormal);
      `,
      )
      shader.fragmentShader =
        'uniform sampler2D cityConcrete, cityRelief, cityRough; varying vec3 cityP; varying vec3 cityN;\n' +
        shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        vec3 axis = pow(abs(normalize(cityN)), vec3(5.));
        axis /= max(dot(axis, vec3(1.)), .001);
        vec3 tx = texture2D(cityConcrete, cityP.zy * .19).rgb * axis.x
                + texture2D(cityConcrete, cityP.xz * .19).rgb * axis.y
                + texture2D(cityConcrete, cityP.xy * .19).rgb * axis.z;
        diffuseColor.rgb *= clamp(pow(tx * 2.9 + .23, vec3(.8)), vec3(.42), vec3(1.55));
      `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        vec3 rn = abs(normalize(cityN));
        vec2 ru = rn.y > .65 ? cityP.xz : (rn.x > rn.z ? cityP.zy : cityP.xy);
        roughnessFactor = clamp(.55 + .3 * texture2D(cityRough, ru * .19).g - .075 * (1. - rn.y), .55, .85);
      `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        vec3 ax = abs(normalize(cityN));
        vec2 detailUV = ax.y > .65 ? cityP.xz : (ax.x > ax.z ? cityP.zy : cityP.xy);
        vec2 reliefN = texture2D(cityRelief, detailUV * .19).xy * 2. - 1.;
        normal = normalize(normal + vec3(reliefN * .21, 0.));
      `,
      )
    }
    mat.customProgramCacheKey = () => oldKey + '-city-concrete-v1'
    return mat
  }
  const street = new T.MeshStandardMaterial({
    map: pavement,
    roughnessMap: roughness,
    normalMap: normal,
    roughness: 1,
    metalness: 0.25,
    normalScale: new T.Vector2(0.64, 0.64),
  })
  street.onBeforeCompile = (shader) => {
    shader.uniforms.cityTime = k.shared.time
    shader.uniforms.cityAsphaltSource = { value: assets.asphalt }
    shader.fragmentShader = 'uniform sampler2D cityAsphaltSource;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(cityAsphaltSource, fract(vMapUv)).rgb, .06);
    `,
    )
    shader.vertexShader = 'varying vec3 streetP;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      streetP = (modelMatrix * vec4(position, 1.)).xyz;
    `,
    )
    shader.fragmentShader =
      `
      uniform float cityTime;
      varying vec3 streetP;
      vec2 rippleHash(vec2 p) {
        return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))) * 43758.5453);
      }
      vec2 rainRing(vec2 p, float scale, float speed) {
        vec2 cell = floor(p * scale);
        vec2 rnd = rippleHash(cell);
        vec2 local = fract(p * scale) - mix(vec2(.24), vec2(.76), rnd);
        float age = fract(cityTime * speed + rnd.x * 7.31 + rnd.y * 3.17);
        float d = length(local);
        float radius = age * .235;
        float width = max(.012, fwidth(d) * 1.2);
        float edge = exp(-abs(d - radius) / width);
        float echo = exp(-abs(d - radius + .038) / width) * .42;
        float life = smoothstep(0., .07, age) * (1. - age);
        return local / max(d, .001) * (edge - echo) * life;
      }
    ` + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      roughnessFactor = .15 + .15 * roughnessFactor;
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
      #include <normal_fragment_maps>
      vec2 rings = rainRing(streetP.xz, .83, .48) + rainRing(streetP.zx + 8.3, 1.37, .67).yx * .62;
      float nearRing = 1. - smoothstep(9., 23., distance(cameraPosition, streetP));
      vec3 waveN = mat3(viewMatrix) * vec3(rings.x, 0., rings.y);
      normal = normalize(normal + waveN * nearRing * .85);
    `,
    )
  }
  street.customProgramCacheKey = () => 'city-wet-rain-v1'
  k.plane([-6, -0.035, -12], 135, 115, street).rotation.x = -Math.PI / 2
  // Independent impact rings remain visible even when the street is seen at a grazing angle.
  const ringMat = k.shader(
    `
    uniform float time, daylight;
    varying vec2 ringUV;
    varying float seed, distanceToEye;
    void main() {
      vec2 q = (ringUV - .5) * 2.;
      float age = fract(time * (.42 + seed * .23) + seed * 17.);
      float r = length(q);
      float radius = age * .9;
      float width = max(.025, fwidth(r) * .85);
      float edge = exp(-abs(r - radius) / width);
      float echo = exp(-abs(r - radius + .13) / width) * .43;
      float fade = smoothstep(0., .09, age) * (1. - age);
      float visibility = 1. - smoothstep(12., 24., distanceToEye);
      vec3 tint = mix(vec3(.11,.5,.61), vec3(.72,.22,.35), seed);
      if (daylight > .5) tint = vec3(.5);
      gl_FragColor = vec4(tint, (edge + echo) * fade * visibility * .38);
    }
  `,
    {},
    `
    uniform float time;
    varying vec2 ringUV;
    varying float seed, distanceToEye;
    void main() {
      ringUV = uv;
      vec4 w = instanceMatrix * vec4(position, 1.);
      seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.71, 34.93))) * 43758.5);
      distanceToEye = distance(cameraPosition, w.xyz);
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  )
  ringMat.transparent = true
  ringMat.depthWrite = false
  ringMat.blending = T.AdditiveBlending
  const count = 520
  const rings = new T.InstancedMesh(new T.PlaneGeometry(1, 1), ringMat, count)
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))
  let random = 1951
  const rand = () => {
    random = (random * 1664525 + 1013904223) >>> 0
    return random / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const x = i < 170 ? -32 + rand() * 20 : -52 + rand() * 94
    const z = i < 170 ? -9 + rand() * 24 : -44 + rand() * 64
    const size = 0.12 + rand() * 0.43
    matrix.compose(new T.Vector3(x, 0.025 + rand() * 0.002, z), rotation, new T.Vector3(size, size, 1))
    rings.setMatrixAt(i, matrix)
  }
  rings.frustumCulled = false
  k.root.add(rings)
  return { concreteDetail }
}

import * as T from 'three'
import { type Kit, type V } from '@/geometry/kit'
import { type CityAssets } from '@/scene/assets.js'
import { common } from '@/shaders/environment'
import { citySignMaterials, photoCrop, photoCutout } from '@/scene/photo'

export function cityDetails(k: Kit, concrete: T.Material, steel: T.Material, assets: CityAssets) {
  const ink = new T.MeshStandardMaterial({ color: 0x263039, metalness: 0.42, roughness: 0.57 })
  const brass = new T.MeshStandardMaterial({ color: 0x80614b, metalness: 0.62, roughness: 0.48 })
  const signs = citySignMaterials(k, assets)
  const painted = photoCutout(
    new T.MeshStandardMaterial({
      map: photoCrop(k, assets.graffiti, [30, 210, 1280, 510]),
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    assets.graffitiDecal,
  )
  for (const side of [-1, 1]) {
    const wall = k.group([-22 + side * 3.33, 0, 5])
    wall.rotation.y = (-side * Math.PI) / 2
    const panels: [V, V][] = [],
      trim: [V, V][] = []
    for (let y = 2; y < 38; y += 4.4) {
      for (const x of [-3.75, 3.75]) {
        panels.push([
          [x, y, 0.035],
          [1.55, 4.15, 0.14],
        ])
        trim.push([
          [x - 0.68, y, 0.14],
          [0.055, 3.9, 0.08],
        ])
        trim.push([
          [x + 0.68, y, 0.14],
          [0.055, 3.9, 0.08],
        ])
      }
    }
    k.boxes(panels, concrete, wall)
    k.boxes(trim, steel, wall)
    for (const x of [-4.65, 4.65]) {
      k.tube([x, 19, 0.34], 0.14, 38, steel, wall, 14)
      for (let y = 1; y < 38; y += 2.2) {
        k.tube([x, y, 0.34], 0.205, 0.11, brass, wall, 14)
        k.box([x, y, 0.13], [0.48, 0.12, 0.34], ink, wall)
      }
    }
    for (let i = 0; i < 5; i++) {
      const y = 3.4 + i * 7.25,
        x = (i % 2 ? 1 : -1) * 0.9
      const style = (i + (side > 0 ? 2 : 0)) % 4
      const width = style === 0 || style === 3 ? 1.05 : 2.1
      const height = style === 0 ? 4.2 : style === 3 ? 3.3 : 2.2
      k.box([x, y, 0.33], [width + 0.18, height + 0.18, 0.18], ink, wall)
      k.plane([x, y, 0.43], width, height, signs[style]!, wall)
      k.glow(
        [x, y, 0.45],
        width * 2.5,
        height * 1.5,
        0.07,
        [
          [0.04, 0.75, 0.92],
          [0.9, 0.05, 0.35],
          [1, 0.25, 0.06],
        ][i % 3] as V,
        wall,
      )
      k.plane([i % 2 ? -2.55 : 2.55, y - 0.5, 0.31], 2.25, 1.1, painted, wall)
      if (i < 3) k.plane([i % 2 ? 2.55 : -2.55, y + 0.7, 0.31], 2.1, 1.45, painted, wall)
    }
  }
  for (const [x, y, z, w, h] of [
    [-30, 2.1, 10.18, 3.8, 3.4],
    [-15.5, 2.1, 10.18, 3.8, 3.4],
    [-32, 5.6, -2.8, 4.6, 3.2],
    [-12, 5.2, -2.8, 4.3, 3.2],
  ] as [number, number, number, number, number][])
    k.plane([x, y, z], w, h, painted)

  const projection = k.shader(
    common +
      `
    uniform sampler2D figure, original;
    void main() {
      float scan = .76 + .24 * sin(st.y * 730. - time * 7.);
      float glitch = step(.993, fract(sin(floor(st.y * 43.) * 37.1 + floor(time * 8.)) * 4375.1));
      vec2 q = st + vec2(glitch * .009 * sin(time * 19.), 0.);
      vec4 c = texture2D(figure, q);
      c.rgb = texture2D(original, q * vec2(700./1344.,740./756.) + vec2(320./1344.,1.-755./756.)).rgb;
      float pulse = .90 + .10 * sin(time * 3.1);
      gl_FragColor = vec4(c.rgb * 1.7, c.a * scan * pulse * smoothstep(.08, .8, length(cameraPosition-p)) * .92);
    }
  `,
    { figure: { value: assets.geishaCutout }, original: { value: assets.geisha } },
  )
  projection.transparent = true
  projection.depthWrite = false
  projection.side = T.DoubleSide
  projection.blending = T.AdditiveBlending
  for (const [x, y, z, w] of [
    [-22, 21, -6, 5.3],
    [-3, 18, -21, 5.4],
    [-7, 12, -14, 4.8],
  ] as [number, number, number, number][]) {
    k.plane([x, y, z], w, (w * 740) / 700, projection)
    k.glow([x, y - w * 0.52, z + 0.05], w * 1.5, w * 0.56, 0.16, [0.03, 0.64, 0.82])
    const emitter = k.tube([x, y - w * 0.57, z], w * 0.32, 0.35, steel, k.root, 24)
    emitter.scale.z *= 0.65
  }
  // The descent crosses this suspended projection before entering the lower city.
  const crossing = k.plane([-22, 28, 7.4], 5.5, (5.5 * 740) / 700, projection)
  crossing.rotation.x = -Math.PI / 2
  k.plane([-22, 21.5, 16], 4.5, (4.5 * 740) / 700, projection)
}

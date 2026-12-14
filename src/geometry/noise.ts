import * as T from 'three'
import { rng } from '@/lib/math'

// Seamless multiscale aggregate. The three channels encode strata, pits and grains.
export function stoneNoise() {
  const size = 512,
    r = rng(613),
    data = new Uint8Array(size * size * 4)
  const sum = new Float32Array(size * size)
  for (let n = 4; n <= 512; n *= 2) {
    const field = Float32Array.from({ length: n * n }, () => r() - 0.5)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const fx = (x * n) / size,
          fy = (y * n) / size,
          i = Math.floor(fx),
          j = Math.floor(fy)
        let a = fx - i,
          b = fy - j
        a *= a * (3 - 2 * a)
        b *= b * (3 - 2 * b)
        const u = (i + 1) % n,
          v = (j + 1) % n
        const f =
          (field[j * n + i] * (1 - a) + field[j * n + u] * a) * (1 - b) +
          (field[v * n + i] * (1 - a) + field[v * n + u] * a) * b
        sum[y * size + x] += f * (4 / n) ** 0.39
      }
  }
  for (let i = 0; i < size * size; i++) {
    data[4 * i] = Math.min(255, Math.max(0, 128 + sum[i] * 118))
    data[4 * i + 1] = r() * 255
    data[4 * i + 2] = r() ** 5 * 255
    data[4 * i + 3] = 255
  }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

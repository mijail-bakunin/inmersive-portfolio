import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

// Usage: node scripts/prepare-city-facades.mjs <canyon> <horizon> <relief>
const [canyon, horizon, relief] = process.argv.slice(2)
if (!canyon || !horizon || !relief) throw new Error('Provide canyon, horizon and relief references.')
const out = 'public/images/city'
await mkdir(out, { recursive: true })

// Sample only architectural surfaces from the supplied illustrations. Corners run clockwise.
async function extract(file, corners, name, width = 512, height = 768) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const color = Buffer.alloc(width * height * 3)
  const light = Buffer.alloc(color.length)
  const rough = Buffer.alloc(color.length)
  const lum = new Float32Array(width * height)
  const [a, b, c, d] = corners
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1),
        v = y / (height - 1)
      const px = Math.max(
        0,
        Math.min(
          info.width - 1.001,
          (1 - v) * ((1 - u) * a[0] + u * b[0]) + v * ((1 - u) * d[0] + u * c[0]),
        ),
      )
      const py = Math.max(
        0,
        Math.min(
          info.height - 1.001,
          (1 - v) * ((1 - u) * a[1] + u * b[1]) + v * ((1 - u) * d[1] + u * c[1]),
        ),
      )
      const ix = Math.floor(px),
        iy = Math.floor(py),
        fx = px - ix,
        fy = py - iy
      const i = (y * width + x) * 3
      const rgb = [0, 1, 2].map((ch) => {
        const sample = (sx, sy) => data[(sy * info.width + sx) * info.channels + ch]
        return (
          (1 - fy) * ((1 - fx) * sample(ix, iy) + fx * sample(ix + 1, iy)) +
          fy * ((1 - fx) * sample(ix, iy + 1) + fx * sample(ix + 1, iy + 1))
        )
      })
      const l = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722
      lum[y * width + x] = l
      const warm = rgb[0] > rgb[2] * 1.07
      const lit = name === 'relief' ? 0 : Math.max(0, Math.min(1, (l - (warm ? 91 : 112)) / 68))
      for (let ch = 0; ch < 3; ch++) {
        color[i + ch] = Math.min(255, Math.round(255 * Math.pow(rgb[ch] / 255, 0.86)))
        light[i + ch] = Math.round(rgb[ch] * lit)
        rough[i + ch] = Math.round(215 - lit * 134 - Math.max(0, l - 70) * 0.13)
      }
    }
  const normal = Buffer.alloc(color.length)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3
      const dx =
        (lum[y * width + Math.min(width - 1, x + 1)] - lum[y * width + Math.max(0, x - 1)]) / 255
      const dy =
        (lum[Math.min(height - 1, y + 1) * width + x] - lum[Math.max(0, y - 1) * width + x]) / 255
      const n = Math.hypot(dx * 2.5, dy * 2.5, 1)
      normal[i] = Math.round(128 - ((dx * 2.5) / n) * 127)
      normal[i + 1] = Math.round(128 + ((dy * 2.5) / n) * 127)
      normal[i + 2] = Math.round(128 + 127 / n)
    }
  for (const [suffix, bytes] of [
    ['color', color],
    ['normal', normal],
    ['roughness', rough],
    ['emissive', light],
  ]) {
    if (name === 'relief' && (suffix === 'roughness' || suffix === 'emissive')) continue
    await sharp(bytes, { raw: { width, height, channels: 3 } })
      .webp({ quality: suffix === 'normal' ? 94 : 90 })
      .toFile(path.join(out, name + '-' + suffix + '.webp'))
  }
}
await extract(
  canyon,
  [
    [1190, 5],
    [1343, 5],
    [1343, 239],
    [1190, 260],
  ],
  'facade-0',
)
await extract(
  canyon,
  [
    [0, 305],
    [126, 315],
    [126, 727],
    [0, 746],
  ],
  'facade-1',
)
await extract(
  horizon,
  [
    [464, 76],
    [559, 91],
    [559, 159],
    [464, 145],
  ],
  'facade-2',
  768,
  512,
)
await extract(
  relief,
  [
    [2, 2],
    [1341, 2],
    [1341, 754],
    [2, 754],
  ],
  'relief',
  1024,
  576,
)

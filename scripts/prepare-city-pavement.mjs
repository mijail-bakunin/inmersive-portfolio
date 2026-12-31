import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

// Usage: node scripts/prepare-city-pavement.mjs <pavement reference>
const file = process.argv[2]
if (!file) throw new Error('Provide the pavement reference.')
const out = process.env.CITY_OUTPUT || 'public/images/city'
await mkdir(out, { recursive: true })
const sw = 1152,
  sh = 648,
  ox = 112,
  oy = 80,
  w = sw - ox,
  h = sh - oy
const { data } = await sharp(file)
  .resize(sw, sh, { fit: 'fill' })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
const color = Buffer.alloc(w * h * 3),
  rough = Buffer.alloc(color.length),
  normal = Buffer.alloc(color.length)
const luminance = new Float32Array(w * h)
const smooth = (x) => x * x * (3 - 2 * x)
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const ax = smooth(Math.min(1, x / ox)),
      ay = smooth(Math.min(1, y / oy))
    const xs =
      x < ox
        ? [
            [x, ax],
            [x + w, 1 - ax],
          ]
        : [[x, 1]]
    const ys =
      y < oy
        ? [
            [y, ay],
            [y + h, 1 - ay],
          ]
        : [[y, 1]]
    const rgb = [0, 0, 0]
    for (const [sx, wx] of xs)
      for (const [sy, wy] of ys)
        for (let c = 0; c < 3; c++) rgb[c] += data[(sy * sw + sx) * 3 + c] * wx * wy
    const l = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722,
      i = (y * w + x) * 3
    luminance[y * w + x] = l / 255
    const chroma = Math.max(...rgb) - Math.min(...rgb)
    const r = Math.max(65, Math.min(210, 172 - chroma * 0.7 - Math.max(0, 70 - l) * 0.65))
    for (let c = 0; c < 3; c++) {
      color[i + c] = Math.round(l * 0.4 + rgb[c] * 0.6)
      rough[i + c] = Math.round(r)
    }
  }
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const dx = luminance[y * w + ((x + 1) % w)] - luminance[y * w + ((x + w - 1) % w)]
    const dy = luminance[((y + 1) % h) * w + x] - luminance[((y + h - 1) % h) * w + x]
    const nx = -dx * 3,
      ny = dy * 3,
      inv = 1 / Math.hypot(nx, ny, 1),
      i = (y * w + x) * 3
    normal[i] = Math.round(128 + nx * inv * 127)
    normal[i + 1] = Math.round(128 + ny * inv * 127)
    normal[i + 2] = Math.round(128 + inv * 127)
  }
for (const [suffix, bytes] of [
  ['color', color],
  ['normal', normal],
  ['roughness', rough],
]) {
  await sharp(bytes, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: suffix === 'normal' ? 94 : 90 })
    .toFile(path.join(out, 'pavement-' + suffix + '.webp'))
}

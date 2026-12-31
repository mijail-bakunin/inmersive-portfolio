import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

// Usage: node scripts/prepare-city-materials.mjs <concrete image> <pavement image>
const [concrete, pavement] = process.argv.slice(2)
if (!concrete || !pavement) throw new Error('Provide the two source images.')
const out = 'public/images/city'
await mkdir(out, { recursive: true })
async function material(source, name, crop, floor = false) {
  const { data, info } = await sharp(source)
    .extract(crop)
    .resize(384, 384)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const n = info.width,
    size = n * 2
  const color = Buffer.alloc(size * size * 3),
    normal = Buffer.alloc(color.length),
    rough = Buffer.alloc(color.length)
  const lum = new Float32Array(size * size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const sx = x < n ? x : size - 1 - x,
        sy = y < n ? y : size - 1 - y
      const src = (sy * n + sx) * 3,
        dst = (y * size + x) * 3
      const l = data[src] * 0.2126 + data[src + 1] * 0.7152 + data[src + 2] * 0.0722
      lum[y * size + x] = l / 255
      for (let c = 0; c < 3; c++)
        color[dst + c] = Math.max(0, Math.min(255, l * 0.72 + data[src + c] * 0.28))
      const r = floor ? 75 + Math.min(115, l * 0.8) : 145 + l * 0.38
      rough.fill(r, dst, dst + 3)
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = lum[y * size + ((x + 1) % size)] - lum[y * size + ((x + size - 1) % size)]
      const dy = lum[((y + 1) % size) * size + x] - lum[((y + size - 1) % size) * size + x]
      const nx = -dx * 3,
        ny = dy * 3,
        inv = 1 / Math.hypot(nx, ny, 1),
        i = (y * size + x) * 3
      normal[i] = 128 + nx * inv * 127
      normal[i + 1] = 128 + ny * inv * 127
      normal[i + 2] = 128 + inv * 127
    }
  for (const [suffix, bytes] of [
    ['color', color],
    ['normal', normal],
    ['roughness', rough],
  ]) {
    await sharp(bytes, { raw: { width: size, height: size, channels: 3 } })
      .webp({ quality: suffix === 'normal' ? 92 : 88 })
      .toFile(path.join(out, name + '-' + suffix + '.webp'))
  }
}
await material(concrete, 'concrete', { left: 65, top: 80, width: 540, height: 540 })
process.argv[2] = pavement
await import('./prepare-city-pavement.mjs')

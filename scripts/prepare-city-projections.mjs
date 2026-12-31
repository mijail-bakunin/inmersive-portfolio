import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

// Usage: node scripts/prepare-city-projections.mjs <hologram image> <graffiti image>
const [hologram, graffiti, skyline] = process.argv.slice(2)
if (!hologram || !graffiti) throw new Error('Provide hologram and graffiti source images.')
const out = process.env.CITY_OUTPUT || 'public/images/city'
await mkdir(out, { recursive: true })
const clamp = (x) => Math.max(0, Math.min(255, x))
const crop = { left: 320, top: 15, width: 700, height: 740 }
const { data: h, info: hi } = await sharp(hologram)
  .extract(crop)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
// Restrict the projection to the figure, leaving the photographed wall transparent.
const silhouette = Buffer.from(`<svg width="700" height="740" xmlns="http://www.w3.org/2000/svg">
  <path fill="white" d="M 236,65 Q 247,47 271,46 Q 300,14 350,20 Q 402,17 436,48
  L 469,59 458,74 440,76 Q 460,117 441,168 L 427,191 419,220
  Q 441,239 469,261 L 538,298 516,338 Q 559,433 594,521
  L 653,674 676,735 604,740 561,669 502,539 475,494
  L 478,603 505,740 202,740 226,609 225,507
  Q 182,600 146,676 L 111,740 30,740 60,682
  Q 113,526 159,419 L 187,336 162,298 233,262
  Q 261,242 280,217 L 272,188 257,166 Q 246,112 266,77 L 236,72 Z"/>
  <path fill="white" d="M 234,54 L 467,34 469,40 235,61 Z M 231,85 L 461,52 463,58 233,92 Z"/>
</svg>`)
const mask = await sharp(silhouette).blur(2).ensureAlpha().raw().toBuffer()
const rgba = Buffer.alloc(hi.width * hi.height * 4)
for (let y = 0; y < hi.height; y++)
  for (let x = 0; x < hi.width; x++) {
    const a = (y * hi.width + x) * 3,
      b = (y * hi.width + x) * 4
    const r = h[a],
      g = h[a + 1],
      blue = h[a + 2]
    const chroma = Math.max(r, g, blue) - Math.min(r, g, blue)
    const strength = Math.max(0, Math.min(1, (chroma - 13) / 57))
    const fade = Math.min(1, y / 18, (hi.height - y) / 20, x / 18, (hi.width - x) / 18)
    rgba[b] = r
    rgba[b + 1] = g
    rgba[b + 2] = blue
    rgba[b + 3] = clamp((255 * strength * fade * mask[b + 3]) / 255)
  }
await sharp(rgba, { raw: { width: hi.width, height: hi.height, channels: 4 } })
  .webp({ quality: 94, alphaQuality: 95 })
  .toFile(out + '/projection.webp')
const cropG = { left: 30, top: 210, width: 1280, height: 510 }
const base = sharp(graffiti).extract(cropG).removeAlpha()
const { data: g, info: gi } = await base.clone().raw().toBuffer({ resolveWithObject: true })
const blurred = await base.clone().blur(13).raw().toBuffer()
const paint = Buffer.alloc(gi.width * gi.height * 4)
for (let p = 0; p < gi.width * gi.height; p++) {
  const i = p * 3,
    j = p * 4
  const l = g[i] * 0.2126 + g[i + 1] * 0.7152 + g[i + 2] * 0.0722
  const bl = blurred[i] * 0.2126 + blurred[i + 1] * 0.7152 + blurred[i + 2] * 0.0722
  const chroma = Math.max(g[i], g[i + 1], g[i + 2]) - Math.min(g[i], g[i + 1], g[i + 2])
  const alpha = Math.max(chroma - 18, Math.abs(l - bl) - 15)
  paint[j] = g[i]
  paint[j + 1] = g[i + 1]
  paint[j + 2] = g[i + 2]
  paint[j + 3] = clamp(alpha * 4)
}
await sharp(paint, { raw: { width: gi.width, height: gi.height, channels: 4 } })
  .webp({ quality: 90, alphaQuality: 95 })
  .toFile(out + '/paint.webp')

if (skyline)
  await sharp(skyline)
    .webp({ quality: 88 })
    .toFile(out + '/skyline.webp')

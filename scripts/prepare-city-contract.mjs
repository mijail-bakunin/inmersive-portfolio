import sharp from 'sharp'
import { mkdir, copyFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
const root = 'public/textures',
  out = root + '/derived'
await mkdir(out, { recursive: true })
const src = (name) => root + '/' + name + '.jpeg'
const save = (data, width, height, name, channels = 3) =>
  sharp(data, { raw: { width, height, channels } })
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(out + '/' + name + '.webp')
async function surface(name, output, rough = false) {
  const { data, info } = await sharp(src(name))
    .resize(1024, 576, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info,
    normal = Buffer.alloc(w * h * 3),
    r = Buffer.alloc(w * h * 3)
  const l = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++)
    l[i] = (data[i * 3] * 0.2126 + data[i * 3 + 1] * 0.7152 + data[i * 3 + 2] * 0.0722) / 255
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        dx = (l[y * w + ((x + 1) % w)] - l[y * w + ((x + w - 1) % w)]) * 3.2
      const dy = (l[((y + 1) % h) * w + x] - l[((y + h - 1) % h) * w + x]) * 3.2
      const inv = 1 / Math.hypot(dx, dy, 1)
      normal[i * 3] = Math.round(128 - dx * inv * 127)
      normal[i * 3 + 1] = Math.round(128 + dy * inv * 127)
      normal[i * 3 + 2] = Math.round(128 + inv * 127)
      r.fill(Math.round(255 * Math.max(0, Math.min(1, 0.9 - l[i] * 0.65))), i * 3, i * 3 + 3)
    }
  await save(normal, w, h, output + '-normal')
  if (rough) await save(r, w, h, output + '-rough')
}
await surface('wet-concrete', 'concrete', true)
await surface('bauhaus-relief', 'relief')
await surface('oxidized-ducts', 'ducts')
const work = await mkdtemp(join(tmpdir(), 'strata-city-'))
function run(script, args) {
  const p = spawnSync(process.execPath, ['scripts/' + script, ...args], {
    stdio: 'inherit',
    env: { ...process.env, CITY_OUTPUT: work },
  })
  if (p.status !== 0) throw new Error(script + ' failed')
}
run('prepare-city-pavement.mjs', [src('wet-asphalt')])
run('prepare-city-projections.mjs', [src('geisha'), src('street-graffiti')])
run('prepare-city-people.mjs', [src('street-scale')])
for (const [from, to] of [
  ['pavement-color', 'asphalt-color'],
  ['pavement-normal', 'asphalt-normal'],
  ['pavement-roughness', 'asphalt-rough'],
  ['paint', 'graffiti'],
  ['projection', 'geisha'],
  ...[0, 1, 2].map((i) => ['person-' + i, 'person-' + i]),
  ...[0, 1, 2].flatMap((i) =>
    ['color', 'normal', 'roughness', 'emissive'].map((s) => [
      'facade-' + i + '-' + s,
      'facade-' + i + '-' + s,
    ]),
  ),
])
  await copyFile(
    (from.startsWith('facade-') ? 'public/images/city' : work) + '/' + from + '.webp',
    out + '/' + to + '.webp',
  )
for (const [i, box] of [
  [235, 63, 130, 624],
  [560, 165, 197, 193],
  [781, 294, 258, 195],
  [1118, 188, 70, 226],
].entries()) {
  const [left, top, width, height] = box
  const { data } = await sharp(src('neon-signs'))
    .extract({ left, top, width, height })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let p = 0; p < data.length; p += 3) {
    const hi = Math.max(data[p], data[p + 1], data[p + 2]),
      lo = Math.min(data[p], data[p + 1], data[p + 2])
    const light =
      Math.max(0, Math.min(1, (hi - 80) / 100)) * Math.max(0, Math.min(1, (hi - lo - 12) / 55))
    for (let c = 0; c < 3; c++) data[p + c] = Math.round(data[p + c] * light)
  }
  await save(data, width, height, 'sign-' + i)
}
async function cutout(source, box, path, name) {
  const [left, top, width, height] = box
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="' +
      box.join(' ') +
      '"><path fill="white" d="' +
      path +
      '"/></svg>',
  )
  const mask = await sharp(svg).blur(0.7).png().toBuffer()
  await sharp(src(source))
    .extract({ left, top, width, height })
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(out + '/' + name + '.webp')
}
await cutout(
  'aircraft-scale',
  [440, 60, 790, 375],
  'M445 111 L500 91 574 74 646 72 710 84 775 88 838 98 916 103 971 117 1028 134 1080 148 1101 157 1174 138 1138 173 1174 199 1165 224 1134 244 1167 262 1160 305 1140 326 1172 351 1124 344 1082 361 1020 370 968 378 933 380 914 423 900 421 882 382 802 366 741 354 671 347 597 327 548 303 504 269 481 230 464 205 456 160 Z',
  'ship-0',
)
await cutout(
  'aircraft-scale',
  [126, 345, 795, 365],
  'M128 566 L208 518 234 472 253 458 231 366 251 377 294 445 352 426 401 404 489 393 525 405 570 423 620 449 676 475 746 496 820 515 904 541 918 555 907 581 858 605 816 618 767 627 707 636 661 628 612 619 574 605 525 610 481 632 418 654 356 673 295 698 274 696 295 664 335 635 357 608 315 593 274 577 235 567 196 574 Z',
  'ship-1',
)
{
  const { data, info } = await sharp(src('hud'))
    .extract({ left: 342, top: 35, width: 660, height: 660 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const rgba = Buffer.alloc(info.width * info.height * 4)
  for (let i = 0; i < info.width * info.height; i++) {
    const r = data[i * 3],
      g = data[i * 3 + 1],
      b = data[i * 3 + 2],
      v = Math.max(r, g, b)
    rgba[i * 4] = r
    rgba[i * 4 + 1] = g
    rgba[i * 4 + 2] = b
    rgba[i * 4 + 3] = Math.max(0, Math.min(255, (v - 14) * 2.8))
  }
  await save(rgba, info.width, info.height, 'hud-ring', 4)
}

await rm(work, { recursive: true, force: true })

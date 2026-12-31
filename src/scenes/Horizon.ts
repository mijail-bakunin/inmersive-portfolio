import * as T from 'three'
import { Kit, type V } from '@/geometry/kit'
import { contour } from '@/geometry/trace'
import { mist } from './Entrance'
import { common } from '@/shaders/environment'
import { levels } from '@/config/quality'
import { rng } from '@/lib/math'
import { get, motion } from '@/experience/state'
import { clamp, smooth } from '@/experience/transition'

const { PI, sin, cos } = Math

function walker(k: Kit, z: number, scale: number) {
  const root = k.group([0, 0, z])
  root.scale.setScalar(scale)
  root.rotation.y = -PI * 0.5

  const mat = k.surface(3, 0.34)
  const rim = k.flat([1, 0.38, 0.12])

  const body = k.group([0, 0.96, 0], root)
  k.ball([0, 0.67, 0], [0.092, 0.125, 0.105], mat, body, 16)
  k.tube([0, 0.54, 0], 0.058, 0.14, mat, body, 12)
  k.ball([0, 0.24, 0], [0.19, 0.35, 0.125], mat, body, 16)
  k.tube([0, 0.02, 0], 0.16, 0.26, mat, body, 12)
  k.box([0, 0.31, -0.125], [0.024, 0.24, 0.018], rim, body)

  const limbs: { hip: T.Group; knee: T.Group; shoulder: T.Group; elbow: T.Group; side: number }[] = []
  for (const side of [-1, 1]) {
    const hip = k.group([0.088 * side, 0.92, 0], root)
    k.ball([0, -0.22, 0], [0.084, 0.26, 0.09], mat, hip, 12)
    const knee = k.group([0, -0.45, 0], hip)
    k.ball([0, -0.22, 0], [0.056, 0.24, 0.06], mat, knee, 12)
    k.ball([0, -0.44, 0.04], [0.064, 0.045, 0.12], mat, knee, 12)

    const shoulder = k.group([0.21 * side, 0.36, 0], body)
    k.ball([0, -0.17, 0], [0.058, 0.2, 0.064], mat, shoulder, 12)
    const elbow = k.group([0, -0.35, 0], shoulder)
    k.ball([0, -0.15, 0], [0.044, 0.18, 0.05], mat, elbow, 12)

    limbs.push({ hip, knee, shoulder, elbow, side })
  }

  return (time: number, reduced: boolean) => {
    const span = 32
    const speed = reduced ? 0 : 1.08
    const x = 16 - ((time * speed + 7.5) % span)
    root.position.x = x

    const stride = reduced ? 0 : time * 3.1
    body.position.y = 0.96 + Math.abs(sin(stride)) * 0.032
    body.rotation.z = sin(stride) * 0.025

    for (const l of limbs) {
      const phase = stride + (l.side > 0 ? 0 : PI)
      const swing = sin(phase)
      l.hip.rotation.x = swing * 0.46
      l.knee.rotation.x = Math.max(0, -cos(phase)) * 0.58
      l.shoulder.rotation.x = -swing * 0.34
      l.elbow.rotation.x = -0.18 - Math.max(0, swing) * 0.22
    }
  }
}

export function horizon(k: Kit) {
  k.ground()
  k.sky()
  k.dust(604)

  const energy = { value: 0 }
  const scatter = { value: 0 }

  const monumentMat = k.shader(
    common +
      `
    uniform float energy, scatter, proximity;
    uniform vec3 hit;
    void main(){
      vec3 N = normalize(n);
      vec3 V = normalize(cameraPosition - p);
      vec3 an = abs(N);
      vec2 q = an.y > .62 ? p.xz : (an.x > .71 ? p.zy : p.xy);
      vec3 a = texture2D(rock, q * .18).rgb;
      vec3 b = texture2D(rock, q * vec2(.85, .32)).rgb;
      float grit = (a.g - .5) * .42 + (b.r - .5) * .48;
      float cement = clamp(.82 + grit - .65 * a.b, .12, 1.5);

      float sky = .38 + .62 * sat(.3 + N.y + N.x * .35);
      float ao = .48 + .52 * smoothstep(0., 3.2, p.y);
      vec3 col = vec3(.86, .87, .9) * cement * (.14 + .38 * sky) * ao;

      float rim = pow(1. - max(0., dot(N, V)), 3.);
      col += fire * rim * (.34 + .55 * energy);

      vec2 gridCoord = p.xy * 1.65 + vec2(p.z * .45, -time * .12);
      vec2 grid = abs(fract(gridCoord) - .5) / max(fwidth(gridCoord), vec2(.0001));
      float wire = 1. - smoothstep(.04, .92, min(grid.x, grid.y));

      float hitDist = distance(p, hit);
      float shock = proximity * (1. - smoothstep(.4, 6.5, hitDist));
      float wave = sin(hitDist * 2.4 - time * 5.5) * exp(-hitDist * .28) * proximity;
      float reveal = clamp(scatter * 1.15 + energy * .95 + shock * .85 + max(0., wave), 0., 1.);

      float grainMask = a.r * .65 + b.g * .35;
      if (reveal > .18 && grainMask < (reveal - .18) * 1.05 && wire < .25) discard;

      vec3 neon = mix(vec3(.78, .86, 1.), fire, clamp(.35 + shock + energy * .6, 0., 1.));
      col = mix(col, col * .22 + neon * wire * (1.1 + energy * .9), clamp(reveal * .95 + .08, 0., 1.));

      float dist = length(cameraPosition - p);
      float fog = smoothstep(14., 46., dist);
      col = mix(col, vec3(.14, .145, .17), fog * .94);
      if (daylight > .5) col = mix(vec3(.92 - col.r * .72), vec3(.91), fog * .7);
      gl_FragColor = vec4(col, 1.);
    }`,
    { energy, scatter },
  )
  monumentMat.side = T.DoubleSide

  // Monumento imposible Bauhaus-Brutalista atravesable (z = 20.5 -> z = 12.6)
  const monument = k.group([0, 0, 0])

  k.box([-3.6, 4.8, 20.5], [1.9, 9.6, 2.2], monumentMat, monument)
  k.box([3.6, 5.4, 20.5], [1.9, 10.8, 2.2], monumentMat, monument)
  k.box([0.4, 8.4, 20.5], [11.2, 1.35, 2.5], monumentMat, monument)
  k.box([-0.6, 9.45, 20.5], [6.4, 0.75, 1.6], monumentMat, monument)
  k.box([-2.62, 4.6, 20.5], [0.05, 8.2, 0.08], k.flat([1, 0.34, 0.08]), monument)
  k.box([2.62, 4.6, 20.5], [0.05, 8.2, 0.08], k.flat([1, 0.34, 0.08]), monument)
  k.box([0, 7.7, 20.5], [5.3, 0.05, 0.08], k.flat([1, 0.55, 0.18]), monument)

  const frameA = k.box([-1.85, 4.2, 16.6], [0.85, 8.4, 1.4], monumentMat, monument)
  frameA.rotation.z = -0.14
  const frameB = k.box([1.95, 4.4, 16.2], [0.85, 8.8, 1.4], monumentMat, monument)
  frameB.rotation.z = 0.14
  const crossBeam = k.box([0, 6.6, 16.4], [8.8, 0.72, 1.2], monumentMat, monument)
  crossBeam.rotation.z = -0.075

  const coreGroup = k.group([0, 5.35, 14.5], monument)
  const darkSphere = k.ball([0, 0, 0], [1.18, 1.18, 1.18], k.surface(3, 0.32), coreGroup, 64)
  contour(k, darkSphere, new T.SphereGeometry(1.03, 36, 24), 0.75)

  const ringGeo = k.geometry('bauhaus-ring', () => new T.TorusGeometry(2.35, 0.095, 16, 96))
  const ring1 = k.mesh(ringGeo, monumentMat, [0, 0, 0], [1, 1, 1], coreGroup)
  const ring2 = k.mesh(ringGeo, monumentMat, [0, 0, 0], [0.82, 0.82, 0.82], coreGroup)
  ring2.rotation.x = PI * 0.35

  const ringWire = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(3.4, 3.4, 3.4)),
    new T.LineBasicMaterial({ color: new T.Color(1, 0.38, 0.1) }),
  )
  coreGroup.add(ringWire)

  for (const side of [-1, 1]) {
    k.box([side * 3.1, 3.6, 12.6], [0.62, 7.2, 2.8], monumentMat, monument)
    k.box([side * 4.5, 2.1, 12.2], [2.4, 4.2, 1.6], monumentMat, monument)
    k.glow([side * 2.75, 3.6, 12.6], 1.4, 8.5, 1.15)
  }

  // Partículas que se condensan en la arquitectura al cruzar el umbral
  const count = levels[2].points
  const rand = rng(912)
  const pGeo = new T.BufferGeometry()
  const pos = new Float32Array(count * 3)
  const target = new Float32Array(count * 3)
  const seed = new Float32Array(count * 3)

  for (let i = 0; i < count; i++) {
    const mode = rand()
    let tx = 0,
      ty = 0,
      tz = 16.5
    if (mode < 0.32) {
      const side = rand() < 0.5 ? -1 : 1
      if (rand() < 0.72) {
        tx = side * (2.65 + rand() * 1.9)
        ty = rand() * 9.8
        tz = 19.4 + rand() * 2.2
      } else {
        tx = (rand() - 0.5) * 11.2
        ty = 7.75 + rand() * 1.35
        tz = 19.3 + rand() * 2.4
      }
    } else if (mode < 0.68) {
      const a = rand() * PI * 2
      const r = rand() < 0.65 ? 2.35 + (rand() - 0.5) * 0.28 : 1.25 + rand() * 0.25
      tx = cos(a) * r
      ty = 5.35 + sin(a) * r
      tz = 14.5 + (rand() - 0.5) * 0.9
    } else if (mode < 0.88) {
      const lane = (Math.floor(rand() * 8) - 3.5) * 1.45
      tx = lane + (rand() - 0.5) * 0.25
      ty = rand() < 0.5 ? 0.12 + rand() * 0.35 : 7.6 + rand() * 0.6
      tz = 6 + rand() * 17
    } else {
      tx = (rand() - 0.5) * 34
      ty = 0.2 + rand() * 11
      tz = -18 + rand() * 34
    }

    target[i * 3] = tx
    target[i * 3 + 1] = ty
    target[i * 3 + 2] = tz

    pos[i * 3] = tx + (rand() - 0.5) * 16
    pos[i * 3 + 1] = ty + (rand() - 0.5) * 12
    pos[i * 3 + 2] = tz + (rand() - 0.5) * 14

    seed[i * 3] = rand()
    seed[i * 3 + 1] = rand()
    seed[i * 3 + 2] = rand()
  }

  pGeo.setAttribute('position', new T.BufferAttribute(pos, 3))
  pGeo.setAttribute('aTarget', new T.BufferAttribute(target, 3))
  pGeo.setAttribute('aSeed', new T.BufferAttribute(seed, 3))

  const particleMat = k.shader(
    `
    varying float vAlpha, vHot;
    uniform float daylight;
    void main(){
      float d = length(gl_PointCoord - .5);
      float mask = 1. - smoothstep(.06, .5, d);
      vec3 ice = vec3(.84, .9, 1.);
      vec3 ember = vec3(1., .36, .09);
      vec3 col = mix(ice, ember, vHot);
      if (daylight > .5) col = mix(vec3(.12), vec3(.75, .22, .05), vHot);
      gl_FragColor = vec4(col, vAlpha * mask);
    }`,
    { energy, scatter },
    `
    attribute vec3 aTarget, aSeed;
    uniform float time, energy, scatter, proximity;
    uniform vec3 hit;
    uniform vec2 resolution;
    varying float vAlpha, vHot;
    void main(){
      float assemble = 1. - smoothstep(.0, .92, scatter * (1.15 - aSeed.x * .35));
      vec3 p = mix(position, aTarget, assemble);

      float orbit = time * (.28 + aSeed.y * .35) + aSeed.z * 6.2831;
      p += vec3(cos(orbit), sin(orbit * 1.3), sin(orbit)) * (.06 + scatter * .45);

      vec3 toHit = p - hit;
      float dist = length(toHit);
      float cursorForce = proximity * (1. - smoothstep(.3, 5.8, dist));
      vec3 radial = dist > .001 ? toHit / dist : vec3(0., 1., 0.);
      float swirl = sin(dist * 2.2 - time * 6.5);
      p += radial * (cursorForce * (1.85 + .85 * swirl) + energy * (2.4 + aSeed.x * 4.2));
      p.y += energy * (aSeed.y - .35) * 3.8 + cursorForce * .65 * cos(orbit);

      vHot = clamp(aSeed.z * .45 + cursorForce * .95 + energy * .85 + scatter * .5, 0., 1.);
      vAlpha = (.24 + .52 * aSeed.y + cursorForce * .45 + energy * .35) * (.45 + .55 * assemble);

      vec4 mv = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(((.018 + aSeed.x * .028 + cursorForce * .024 + energy * .02) * resolution.y) / max(1., -mv.z), 1.2, 5.2);
    }`,
  )
  particleMat.transparent = true
  particleMat.depthWrite = false
  particleMat.blending = T.AdditiveBlending

  const particles = new T.Points(pGeo, particleMat)
  particles.frustumCulled = false
  k.root.add(particles)

  // Horizonte abierto y megaestructuras brutalistas lejanas
  const distantMat = k.surface(0, 0.36)
  const megastructures: [V, V][] = [
    [
      [-16.5, 6.5, -24],
      [5.8, 13, 4.2],
    ],
    [
      [-11.2, 3.8, -21],
      [4.6, 7.6, 3.4],
    ],
    [
      [-21.5, 9.5, -27],
      [6.4, 19, 5.0],
    ],
    [
      [14.8, 7.2, -25],
      [6.2, 14.4, 4.6],
    ],
    [
      [19.6, 4.4, -21],
      [4.8, 8.8, 3.8],
    ],
    [
      [9.4, 2.3, -19],
      [3.6, 4.6, 2.6],
    ],
    [
      [-2.5, 1.4, -27.5],
      [16.5, 2.8, 2.2],
    ],
  ]
  k.boxes(megastructures, distantMat)

  const beaconMat = k.flat([1, 0.34, 0.08])
  k.boxes(
    [
      [
        [-16.5, 14.8, -24],
        [0.05, 5.5, 0.05],
      ],
      [
        [14.8, 16.0, -25],
        [0.05, 6.2, 0.05],
      ],
      [
        [-2.5, 4.2, -27.5],
        [0.04, 3.4, 0.04],
      ],
    ],
    beaconMat,
  )

  mist(k, [0, 0.28, -6], 34, 1.45)
  mist(k, [0, 0.35, 8], 22, 1.05)
  k.glow([0, 2.4, -24], 26, 9, 0.55, [0.42, 0.46, 0.68])
  k.glow([0, 1.2, -16], 18, 4.5, 0.32, [1, 0.32, 0.08])

  const sensor = k.plane([0, 4.2, 2], 38, 18, k.flat())
  sensor.visible = false
  k.picks.push({ object: sensor, id: 0 })

  const stepWalker = walker(k, -3.8, 0.72)

  k.ticks.push((time, dt, offset) => {
    const state = get()
    const active = k.active
    const reduced = state.reduced || state.still

    const entryScatter = Math.max(smooth(-offset / 0.48), k.take * 0.85)
    scatter.value = reduced ? 0 : entryScatter

    const holdTarget = active && motion.hold ? 1 : 0
    energy.value = T.MathUtils.damp(energy.value, holdTarget, reduced ? 18 : holdTarget ? 3.2 : 2.1, dt)
    k.dispersed = energy.value
    ;(motion as typeof motion & { horizonEnergy?: number }).horizonEnergy = clamp(
      energy.value + k.shared.proximity.value * 0.45,
    )

    const rotSpeed = reduced ? 0 : time * 0.32 + energy.value * 1.4
    coreGroup.position.y = 5.35 + (reduced ? 0 : sin(time * 0.65) * 0.14)
    darkSphere.rotation.y = rotSpeed * 0.7
    ring1.rotation.set(rotSpeed * 0.55, rotSpeed * 0.85, 0.25)
    ring2.rotation.set(-rotSpeed * 0.75 + 0.9, -rotSpeed * 0.45, -0.35)
    ringWire.rotation.set(rotSpeed * 0.4, -rotSpeed * 0.6, rotSpeed * 0.3)

    const expand = 1 + energy.value * 0.32
    frameA.position.x = -1.85 - energy.value * 1.15
    frameB.position.x = 1.95 + energy.value * 1.15
    crossBeam.position.y = 6.6 + energy.value * 1.25
    coreGroup.scale.setScalar(expand)

    stepWalker(time, reduced)
    particleMat.blending = state.light ? T.NormalBlending : T.AdditiveBlending
    pGeo.setDrawRange(0, levels[k.quality].points)
  })
}

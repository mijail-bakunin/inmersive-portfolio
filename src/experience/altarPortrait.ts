// Camera frames remain in memory and are never recorded or transmitted.
let portrait: HTMLCanvasElement | null = null
let version = 0
export const getAltarPortrait = () => portrait
export const portraitVersion = () => version
export function setAltarPortrait(canvas: HTMLCanvasElement | null) {
  portrait = canvas
  version++
}

type FaceBox = { boundingBox: { x: number; y: number; width: number; height: number } }
type Detector = { detect: (source: HTMLVideoElement) => Promise<FaceBox[]> }
type DetectorConstructor = new (options: { fastMode: boolean; maxDetectedFaces: number }) => Detector

export function createFaceFeed(video: HTMLVideoElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const sample = document.createElement('canvas')
  sample.width = sample.height = 48
  const probe = sample.getContext('2d', { willReadFrequently: true })
  if (!ctx || !probe) throw new Error('Canvas unavailable')
  const Constructor = (window as unknown as { FaceDetector?: DetectorConstructor }).FaceDetector
  let detector: Detector | null = null
  try {
    if (Constructor) detector = new Constructor({ fastMode: true, maxDetectedFaces: 1 })
  } catch {
    /* use local fallback */
  }
  let stopped = false,
    timer = 0
  const fallback = (): FaceBox | null => {
    const side = Math.min(video.videoWidth, video.videoHeight)
    const x = (video.videoWidth - side) / 2,
      y = (video.videoHeight - side) / 2
    probe.drawImage(video, x, y, side, side, 0, 0, 48, 48)
    const pixels = probe.getImageData(0, 0, 48, 48).data
    let skin = 0,
      total = 0,
      eyes = 0,
      cheeks = 0,
      en = 0,
      cn = 0
    for (let j = 8; j < 40; j++)
      for (let i = 12; i < 36; i++) {
        const n = (j * 48 + i) * 4,
          r = pixels[n]!,
          g = pixels[n + 1]!,
          b = pixels[n + 2]!
        const lum = 0.3 * r + 0.59 * g + 0.11 * b
        total++
        if (r > g * 0.97 && r > b * 1.08 && r - b > 9 && lum > 25) skin++
        if (j >= 15 && j <= 22 && (i < 22 || i > 25)) {
          eyes += lum
          en++
        }
        if (j >= 24 && j <= 31) {
          cheeks += lum
          cn++
        }
      }
    if (skin / total < 0.34 || cheeks / cn - eyes / en < 3) return null
    return {
      boundingBox: { x: x + side * 0.24, y: y + side * 0.14, width: side * 0.52, height: side * 0.68 },
    }
  }
  const frame = async () => {
    if (stopped) return
    if (video.readyState >= 2 && video.videoWidth) {
      let face: FaceBox | null = null
      try {
        face = detector ? ((await detector.detect(video))[0] ?? null) : fallback()
      } catch {
        detector = null
        face = fallback()
      }
      if (stopped) return
      if (face) {
        const b = face.boundingBox,
          side = Math.max(b.width, b.height) * 1.35
        ctx.setTransform(-1, 0, 0, 1, 256, 0)
        ctx.drawImage(
          video,
          b.x + (b.width - side) / 2,
          b.y + (b.height - side) / 2,
          side,
          side,
          0,
          0,
          256,
          256,
        )
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        setAltarPortrait(canvas)
      } else if (portrait) {
        ctx.clearRect(0, 0, 256, 256)
        setAltarPortrait(null)
      }
    }
    timer = window.setTimeout(() => void frame(), 65)
  }
  void frame()
  return () => {
    stopped = true
    clearTimeout(timer)
    ctx.clearRect(0, 0, 256, 256)
    probe.clearRect(0, 0, 48, 48)
    setAltarPortrait(null)
  }
}

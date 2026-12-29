// A single still stays in memory for this visit. No image is sent or stored.
let portrait: HTMLCanvasElement | null = null
export const getAltarPortrait = () => portrait
export function captureAltarPortrait(video: HTMLVideoElement) {
  const image = document.createElement('canvas')
  image.width = image.height = 256
  const ctx = image.getContext('2d')
  if (!ctx || !video.videoWidth || !video.videoHeight) throw new Error('Camera frame unavailable')
  const side = Math.min(video.videoWidth, video.videoHeight)
  ctx.translate(256, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(video, (video.videoWidth-side)/2, (video.videoHeight-side)/2, side, side, 0, 0, 256, 256)
  portrait = image
}

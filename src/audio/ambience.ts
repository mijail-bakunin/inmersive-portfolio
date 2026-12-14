import { Music } from './music'
import { get, motion, set } from '@/experience/state'
import { rng } from '@/lib/math'
import { smooth } from '@/experience/transition'

// Frequencies and amplitudes of five continuously crossfaded sound beds.
const voices = [
  [55, 82.41, 110.2, 0.11, 0.032, 240],
  [73.42, 146.94, 220, 0.076, 0.018, 570],
  [98, 146.83, 293.96, 0.061, 0.01, 1050],
  [41.2, 82.41, 123.7, 0.115, 0.062, 345],
  [65.41, 98, 196.18, 0.087, 0.024, 800],
]
export class Ambience {
  context = new AudioContext()
  output = this.context.createGain()
  tones: OscillatorNode[] = []
  gains: GainNode[] = []
  air = this.context.createBiquadFilter()
  wind = this.context.createGain()
  music = new Music(this.context, this.output)
  interval = 0
  visibility = () => this.update()
  constructor() {
    const a = this.context
    this.output.gain.value = 0
    this.output.connect(a.destination)
    for (let i = 0; i < 3; i++) {
      const osc = a.createOscillator(),
        gain = a.createGain()
      osc.type = i === 1 ? 'triangle' : 'sine'
      gain.gain.value = 0
      osc.frequency.value = voices[get().scene][i]
      osc.connect(gain).connect(this.output)
      osc.start()
      this.tones.push(osc)
      this.gains.push(gain)
    }
    const r = rng(102),
      buf = a.createBuffer(1, a.sampleRate * 3, a.sampleRate)
    const samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * r() - 1
    const air = a.createBufferSource()
    air.buffer = buf
    air.loop = true
    this.air.type = 'lowpass'
    this.wind.gain.value = 0
    air.connect(this.air).connect(this.wind).connect(this.output)
    air.start()
    document.addEventListener('visibilitychange', this.visibility)
    this.interval = window.setInterval(() => this.update(), 70)
  }
  update() {
    const t = this.context.currentTime,
      p = motion.scroll,
      i = Math.min(3, Math.floor(p)),
      fraction = smooth(p - i)
    const { audio, volume, project } = get()
    this.music.advance(t, Math.max(0, 1 - Math.abs(p - 3)), audio && !document.hidden)
    const v = (id: number) => voices[i][id] * (1 - fraction) + voices[i + 1][id] * fraction
    const beat =
      Math.max(0, 1 - Math.abs(p - 3)) * Math.pow(0.5 + 0.5 * Math.sin(motion.time * 4.64), 8)
    this.output.gain.setTargetAtTime(audio && !document.hidden ? volume : 0, t, 0.09)
    for (let j = 0; j < 3; j++) {
      this.tones[j].frequency.setTargetAtTime(v(j) + (project !== null ? j * 13 : 0), t, 0.18)
      this.gains[j].gain.setTargetAtTime(
        (0.42 * v(3) * (0.73 + 0.16 * Math.sin(t * 0.35 + j) + beat)) / (1 + j),
        t,
        0.064,
      )
    }
    this.wind.gain.setTargetAtTime(
      0.56 * v(4) + Math.sin(fraction * Math.PI) * 0.08 + (motion.hold ? 0.16 : 0),
      t,
      0.098,
    )
    this.air.frequency.setTargetAtTime(v(5) + beat * 1600 + (motion.hold ? 840 : 0), t, 0.09)
  }
  async toggle() {
    await this.context.resume()
    set({ audio: !get().audio })
    this.update()
  }
  dispose() {
    clearInterval(this.interval)
    document.removeEventListener('visibilitychange', this.visibility)
    this.music.dispose()
    void this.context.close()
  }
}

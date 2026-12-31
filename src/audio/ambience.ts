import { Music } from './music'
import { get, motion, set } from '@/experience/state'
import { rng } from '@/lib/math'
import { smooth, room, lastStop } from '@/experience/transition'

// Frequencies and amplitudes of six continuously crossfaded sound beds.
const voices = [
  [49, 73.42, 98, 0.095, 0.028, 420],
  [43.65, 65.41, 87.3, 0.085, 0.026, 310],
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
  noise: AudioBuffer
  reverb = this.context.createConvolver()
  lastCinema = -1
  nextSpark = 0
  lastWater = 0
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
    this.noise = buf
    const impulse = a.createBuffer(2, Math.floor(a.sampleRate * 1.5), a.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (let i = 0; i < data.length; i++) data[i] = (r() * 2 - 1) * Math.pow(1 - i / data.length, 3.2)
    }
    this.reverb.buffer = impulse
    const roomGain = a.createGain()
    roomGain.gain.value = 0.22
    this.reverb.connect(roomGain).connect(this.output)
    air.buffer = buf
    air.loop = true
    this.air.type = 'lowpass'
    this.wind.gain.value = 0
    air.connect(this.air).connect(this.wind).connect(this.output)
    air.start()
    document.addEventListener('visibilitychange', this.visibility)
    this.interval = window.setInterval(() => this.update(), 70)
  }
  accent(landing: boolean) {
    const a = this.context,
      t = a.currentTime
    const source = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      envelope = a.createGain()
    source.buffer = this.noise
    filter.type = landing ? 'lowpass' : 'bandpass'
    filter.frequency.setValueAtTime(landing ? 170 : 1800, t)
    filter.Q.value = landing ? 0.7 : 2
    envelope.gain.setValueAtTime(0.0001, t)
    envelope.gain.exponentialRampToValueAtTime(landing ? 0.32 : 0.045, t + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + (landing ? 0.26 : 0.085))
    source.connect(filter).connect(envelope)
    envelope.connect(this.output)
    envelope.connect(this.reverb)
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      envelope.disconnect()
    }
    source.start(t, 0, landing ? 0.3 : 0.1)
  }
  splash() {
    const a = this.context,
      t = a.currentTime
    const source = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      gain = a.createGain()
    source.buffer = this.noise
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2400, t)
    filter.frequency.exponentialRampToValueAtTime(160, t + 0.65)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.23, t + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
    source.connect(filter).connect(gain)
    gain.connect(this.output)
    gain.connect(this.reverb)
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    source.start(t, 0, 0.85)
  }
  update() {
    const t = this.context.currentTime,
      p = motion.scroll,
      i = Math.min(lastStop - 1, Math.floor(p)),
      fraction = smooth(p - i)
    const { audio, volume, project } = get()
    if (
      audio &&
      !document.hidden &&
      Math.abs(p - this.lastWater) < 0.2 &&
      this.lastWater < 1.85 &&
      p >= 1.85
    )
      this.splash()
    this.lastWater = p
    const rain = smooth((p - 0.85) / 0.14) * (1 - smooth((p - 1.82) / 0.14))
    const submerged = smooth((p - 1.841) / 0.023) * (1 - smooth((p - 1.92) / 0.075))
    const film = p / 0.78
    if (audio && !document.hidden && film >= 0 && film <= 1) {
      const forward = this.lastCinema >= 0 && film > this.lastCinema && film - this.lastCinema < 0.025
      if (forward && this.lastCinema < 0.875 && film >= 0.875) this.accent(true)
      if (forward && film > 0.19 && film < 0.81 && t >= this.nextSpark) {
        this.accent(false)
        this.nextSpark = t + 1.8 + (Math.sin(t * 3) + 1) * 1.2
      }
    }
    this.lastCinema = audio && film <= 1 ? film : -1
    this.music.advance(t, Math.max(0, 1 - Math.abs(p - room.machine)), audio && !document.hidden)
    const v = (id: number) => voices[i][id] * (1 - fraction) + voices[i + 1][id] * fraction
    const beat =
      Math.max(0, 1 - Math.abs(p - room.machine)) *
      Math.pow(0.5 + 0.5 * Math.sin(motion.time * 4.64), 8)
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
      0.56 * v(4) +
        Math.sin(fraction * Math.PI) * 0.08 +
        (motion.hold ? 0.16 : 0) +
        rain * 0.07 +
        submerged * 0.09,
      t,
      0.098,
    )
    this.air.frequency.setTargetAtTime(
      v(5) + beat * 1600 + (motion.hold ? 840 : 0) + rain * 1250 - submerged * 180,
      t,
      0.09,
    )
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

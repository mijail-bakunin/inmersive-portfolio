import { phrase, stepTime, cycleLength, hz } from './score'

// Schedule on the audio clock so scrolling and rendering never set the tempo.
export class Music {
  private next = 0
  private step = 0
  private bus: GainNode
  private echo: DelayNode
  private feedback: GainNode
  private tone: BiquadFilterNode
  constructor(
    private ctx: AudioContext,
    out: GainNode,
  ) {
    this.bus = ctx.createGain()
    this.tone = ctx.createBiquadFilter()
    this.tone.frequency.value = 1850
    this.tone.type = 'lowpass'
    this.bus.connect(this.tone).connect(out)
    this.echo = ctx.createDelay(1)
    this.echo.delayTime.value = stepTime * 3
    this.feedback = ctx.createGain()
    this.feedback.gain.value = 0.26
    this.bus.connect(this.echo).connect(this.feedback)
    this.feedback.connect(this.echo)
    this.feedback.connect(this.tone)
  }
  private voice(
    at: number,
    f: number,
    length: number,
    volume: number,
    attack: number,
    pan: number,
    shape: OscillatorType = 'sine',
    endHz?: number,
  ) {
    const osc = this.ctx.createOscillator(),
      envelope = this.ctx.createGain(),
      field = this.ctx.createStereoPanner()
    osc.type = shape
    osc.frequency.setValueAtTime(f, at)
    if (endHz) osc.frequency.exponentialRampToValueAtTime(endHz, at + length * 0.6)
    field.pan.value = pan
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(volume, at + attack)
    envelope.gain.exponentialRampToValueAtTime(0.00008, at + length)
    osc.connect(envelope).connect(field).connect(this.bus)
    osc.onended = () => {
      osc.disconnect()
      envelope.disconnect()
      field.disconnect()
    }
    osc.start(at)
    osc.stop(at + length + 0.01)
  }
  advance(t: number, industrial: number, playing: boolean) {
    if (!playing) {
      this.next = 0
      return
    }
    if (this.next === 0) {
      this.next = t + 0.03
      this.step = 0
    }
    if (this.next < t) this.next = t + 0.01
    this.tone.frequency.setTargetAtTime(1550 + industrial * 980, t, 0.32)
    while (this.next < t + 0.32) {
      const at = this.next
      const { chord, lead, kick, click } = phrase(this.step)
      if (chord)
        chord.forEach((note, i) => {
          this.voice(
            at,
            hz(note),
            8.7,
            0.089 / (1 + 0.23 * i),
            1.24,
            (i % 2 ? 1 : -1) * 0.31,
            'triangle',
          )
          this.voice(at, hz(note) * 1.002, 8, 0.043, 1.53, (i % 2 ? -1 : 1) * 0.62)
        })
      if (lead) {
        this.voice(at, hz(lead), 3.47, 0.095, 0.081, 0.43 * Math.sin(this.step * 0.2))
        this.voice(at, hz(lead) * 2, 1.6, 0.024, 0.016, -0.38)
      }
      if (kick) this.voice(at, 99, 0.57, 0.078 + 0.039 * industrial, 0.013, 0, 'sine', 47)
      if (click) {
        this.voice(at, 757, 0.148, 0.011 + 0.025 * industrial, 0.005, 0.44, 'sine', 581)
        this.voice(at, 191, 0.29, 0.016 + 0.031 * industrial, 0.008, -0.29, 'triangle', 104)
      }
      this.next += stepTime
      this.step = (this.step + 1) % cycleLength
    }
  }
  dispose() {
    this.feedback.disconnect()
    this.echo.disconnect()
    this.tone.disconnect()
    this.bus.disconnect()
  }
}

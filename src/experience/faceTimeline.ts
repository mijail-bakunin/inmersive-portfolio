const firstCrack = 0.055
const bone = 0.77
const revealMs = 2000
const dustMs = 1500
const returnMs = 850
const stops = [0.22, 0.44, bone, 0.94]

function progressAt(ms: number) {
  return ms <= revealMs
    ? firstCrack + (bone - firstCrack) * (ms / revealMs)
    : bone + (1 - bone) * Math.min(1, (ms - revealMs) / dustMs)
}

function timeAt(progress: number) {
  return progress <= bone
    ? revealMs * Math.max(0, (progress - firstCrack) / (bone - firstCrack))
    : revealMs + (dustMs * (progress - bone)) / (1 - bone)
}

export class FaceTimeline {
  amount = 0
  private held = false
  private start = 0
  private releasedAt = 0

  update(holding: boolean, nowMs: number, reduced: boolean) {
    if (holding !== this.held) {
      this.held = holding
      this.start = nowMs - (holding ? timeAt(this.amount) : 0)
      this.releasedAt = this.amount
    }
    const elapsed = Math.max(0, nowMs - this.start)
    if (!holding) {
      this.amount = reduced ? 0 : Math.max(0, this.releasedAt - elapsed / returnMs)
    } else {
      let target = progressAt(elapsed)
      if (reduced) target = target < 0.34 ? 0.22 : target < 0.64 ? 0.44 : target < 0.94 ? bone : 1
      // Keep one complete frame of each material even if a slow frame spans its entire hold.
      for (const stop of stops) {
        if (this.amount < stop && target >= stop && !(reduced && stop === 0.94)) {
          target = stop
          break
        }
      }
      this.amount = target
    }
    return this.amount
  }
}

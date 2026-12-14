// A sixteen-bar loop. Every entry spans two bars of 4/4 in A minor.
// The sixteenth-note grid is shared by the pad, lead and machine pulse.
export const tempo = 72
export const stepTime = 60 / tempo / 4
export const harmony = [
  [45, 52, 60, 71],
  [41, 48, 57, 64],
  [48, 55, 64, 71],
  [43, 50, 59, 69],
  [45, 52, 60, 67],
  [41, 48, 57, 64],
  [38, 45, 53, 64],
  [40, 47, 55, 62],
]
const motif = [0, 7, 12, 18, 23, 28]
const melody = [2, 3, 1, 2, 3, 2]
export const cycleLength = harmony.length * 32
export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
export function phrase(step: number) {
  const position = step % cycleLength
  const bar = Math.floor(position / 32),
    pulse = position % 32
  const chord = harmony[bar],
    index = motif.indexOf(pulse)
  const accent = index !== -1 && !(bar % 2 === 1 && index === 3)
  const lead = accent ? chord[melody[index]] + (index === 2 || index === 5 ? 12 : 0) : null
  return {
    chord: pulse === 0 ? chord : null,
    lead,
    kick: pulse === 0 || pulse === 16,
    click: pulse % 8 === 6,
  }
}

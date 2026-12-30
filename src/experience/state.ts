import { create } from 'zustand'
import { room } from './transition'
import type { Walker } from './labWalker'
import { catalog, site, type Locale, initialLocale } from '@/config/site'
export type Status = 'loading' | 'ready' | 'static'
type State = {
  locale: Locale
  light: boolean
  scene: number
  status: Status
  reduced: boolean
  menu: boolean
  brief: boolean
  project: number | null
  hover: number | null
  audio: boolean
  volume: number
  quality: number
  manual: boolean
  debug: boolean
  still: boolean
  cinemaPlaying: boolean
  cameraPrompt: boolean
}
export const useStudio = create<State>(() => ({
  locale: initialLocale,
  light: false,
  scene: 0,
  status: 'loading',
  reduced: false,
  menu: false,
  brief: false,
  project: null,
  hover: null,
  audio: false,
  volume: site.volume,
  quality: 1,
  manual: false,
  debug: false,
  still: false,
  cinemaPlaying: false,
  cameraPrompt: false,
}))
export const set = useStudio.setState,
  get = useStudio.getState
// Transient inputs never subscribe the React tree to the render loop.
export const motion = {
  pick: null as [number, number] | null,
  sector: -1,
  scroll: 0,
  x: 0,
  y: 0,
  hold: false,
  facePointer: null as number | null,
  faceKey: '',
  faceClick: false,
  facePulse: 0,
  over: false,
  inside: false,
  artwork: false,
  contactX: 0,
  contactY: 0,
  focus: 0,
  expanded: -1,
  label: null as number | null,
  time: 0,
  skipArrival: -1,
  travelTarget: -1,
  arrivalScene: -1,
  cinemaZoom: 1,
  walkPose: null as Walker | null,
  seekCinema: (progress: number) => {
    void progress
  },
  playCinema: () => {},
  zoomCinema: (amount: number) => {
    void amount
  },
  go: (index: number, fast = false) => {
    void fast
    void index
  },
  fps: 0,
  draws: 0,
  triangles: 0,
  dpr: 1,
  textures: 0,
  geometries: 0,
}

// A press belongs to its pointer, independent of the moving portrait's hit area.
export function holdPortrait(pointer: number | null, key = '') {
  if (get().scene !== room.human || get().status !== 'ready' || get().menu || get().brief) return
  if (pointer !== null) motion.facePointer = pointer
  if (key) motion.faceKey = key
  if (!motion.hold && !get().reduced) motion.facePulse = 1
  motion.hold = true
}
export function releasePortrait(pointer?: number, key?: string) {
  if (pointer === undefined && key === undefined) {
    motion.facePointer = null
    motion.faceKey = ''
  } else {
    if (pointer === motion.facePointer) motion.facePointer = null
    if (key === motion.faceKey) motion.faceKey = ''
  }
  motion.hold = motion.facePointer !== null || !!motion.faceKey
}

export function useText() {
  return useStudio((s) => catalog[s.locale])
}

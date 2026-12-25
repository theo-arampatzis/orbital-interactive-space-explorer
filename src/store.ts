import { create } from 'zustand'
import { planetIdOf, type BodyId } from './data/bodies'
import { setClock } from './lib/clock'
import type { Eclipse } from './lib/eclipses'

/** Slow enough to watch a shadow cross the Earth, in about half a minute. */
const ECLIPSE_SPEED = 1 / 144

/** Simulated days that pass in one real second. */
export const SPEEDS = [
  { daysPerSecond: ECLIPSE_SPEED, label: '10 min/s' },
  { daysPerSecond: 1 / 24, label: '1 hour/s' },
  { daysPerSecond: 1, label: '1 day/s' },
  { daysPerSecond: 10, label: '10 days/s' },
  { daysPerSecond: 100, label: '100 days/s' },
]

const stillPreferred = window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface OrbitalState {
  /** The selected body, or null for the view of the whole system. */
  selectedId: BodyId | null
  /** True while the visitor flies the camera. Nothing is selected then. */
  flying: boolean
  /** While flying, the planet or Sun close by, if any. */
  nearId: BodyId | null
  /** Goes up on every request, so choosing the same body again re-centres it. */
  viewRequest: number
  /** The body under the mouse pointer. */
  hoveredId: BodyId | null
  /** True once the surface maps are here and the bodies are on the page. */
  loaded: boolean
  /** The eclipse on show, if any. The Earth or the Moon is then selected too. */
  eclipse: Eclipse | null
  playing: boolean
  daysPerSecond: number
  select: (id: BodyId | null) => void
  /** Takes off from wherever the camera is now. */
  fly: () => void
  setNear: (id: BodyId | null) => void
  hover: (id: BodyId | null) => void
  setLoaded: () => void
  showEclipse: (eclipse: Eclipse) => void
  setPlaying: (playing: boolean) => void
  setSpeed: (daysPerSecond: number) => void
}

const NOT_FLYING = { flying: false, nearId: null }

export const useOrbital = create<OrbitalState>()((set, get) => ({
  selectedId: null,
  flying: false,
  nearId: null,
  viewRequest: 0,
  hoveredId: null,
  loaded: false,
  eclipse: null,
  // People who have asked their device for reduced motion start time themselves.
  playing: !stillPreferred,
  daysPerSecond: 10,
  select: (id) =>
    set((state) => ({
      ...NOT_FLYING,
      selectedId: id,
      eclipse: null,
      viewRequest: state.viewRequest + 1,
    })),
  fly: () =>
    set((state) => ({
      flying: true,
      nearId: planetIdOf(state.selectedId),
      selectedId: null,
      eclipse: null,
    })),
  // Called in every frame, so tell the page only about a change.
  setNear: (nearId) => {
    if (get().nearId !== nearId) set({ nearId })
  },
  hover: (hoveredId) => set({ hoveredId }),
  setLoaded: () => set({ loaded: true }),
  showEclipse: (eclipse) => {
    // Without motion there is nothing to wait for, so go straight to the deepest moment.
    setClock(stillPreferred ? eclipse.peak : eclipse.start)
    set((state) => ({
      ...NOT_FLYING,
      eclipse,
      selectedId: eclipse.kind === 'solar' ? 'earth' : 'moon',
      viewRequest: state.viewRequest + 1,
      playing: !stillPreferred,
      daysPerSecond: ECLIPSE_SPEED,
    }))
  },
  setPlaying: (playing) => set({ playing }),
  setSpeed: (daysPerSecond) => set({ daysPerSecond }),
}))

/** The planet whose moons are listed, named and given lines: the one being visited, or flown past. */
export const openPlanetId = (state: OrbitalState) => planetIdOf(state.selectedId ?? state.nearId)

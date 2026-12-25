import { create } from 'zustand'
import { planetIdOf, type BodyId } from './data/bodies'
import { setClock } from './lib/clock'
import type { Eclipse } from './lib/eclipses'
import { setTrueScale } from './lib/scale'

/** Slow enough to watch a shadow cross the Earth, in about half a minute. */
const ECLIPSE_SPEED = 1 / 144

const REAL_TIME = 1 / 86_400
const TRAVEL_SPEED = 1 / 1440
const MAP_SPEED = 10

/** For true scale. Faster than this, a planet would be gone before you get to it. */
export const TRUE_SCALE_SPEEDS = [
  { daysPerSecond: REAL_TIME, label: 'Real time' },
  { daysPerSecond: TRAVEL_SPEED, label: '1 min/s' },
  { daysPerSecond: ECLIPSE_SPEED, label: '10 min/s' },
  { daysPerSecond: 1 / 24, label: '1 hour/s' },
  { daysPerSecond: 1, label: '1 day/s' },
]

/** Simulated days that pass in one real second. */
export const SPEEDS = [
  { daysPerSecond: ECLIPSE_SPEED, label: '10 min/s' },
  { daysPerSecond: 1 / 24, label: '1 hour/s' },
  { daysPerSecond: 1, label: '1 day/s' },
  { daysPerSecond: 10, label: '10 days/s' },
  { daysPerSecond: 100, label: '100 days/s' },
]

/** People who have asked their device for reduced motion get jumps in place of flights and trips. */
export const stillPreferred = window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface OrbitalState {
  /** The selected body, or null for the view of the whole system. */
  selectedId: BodyId | null
  /** True while the visitor flies the camera. Nothing is selected then. */
  flying: boolean
  /** True when sizes and distances are the real ones. See lib/scale.ts. */
  trueScale: boolean
  /** Where a trip at the speed of light is going, if there is one. Nothing is selected then. */
  tripTo: BodyId | null
  /** While flying, the planet or Sun close by, if any. */
  nearId: BodyId | null
  /** True once the camera has reached the selected body. */
  arrived: boolean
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
  /** Goes to a body, or to the view of everything. From body to body at true scale, that is a trip. */
  select: (id: BodyId | null) => void
  /** Ends a trip at its goal. */
  arrive: () => void
  /** The camera calls this at the end of its flight. */
  setArrived: () => void
  setScale: (trueScale: boolean) => void
  /** Takes off from wherever the camera is now. */
  fly: () => void
  setNear: (id: BodyId | null) => void
  hover: (id: BodyId | null) => void
  setLoaded: () => void
  showEclipse: (eclipse: Eclipse) => void
  setPlaying: (playing: boolean) => void
  setSpeed: (daysPerSecond: number) => void
}

const NOT_FLYING = { flying: false, nearId: null, tripTo: null }

/** The change that makes the camera go straight to a body, or to the view of everything. */
const lookAt = (id: BodyId | null, { viewRequest }: OrbitalState) => ({
  ...NOT_FLYING,
  selectedId: id,
  arrived: false,
  eclipse: null,
  viewRequest: viewRequest + 1,
})

export const useOrbital = create<OrbitalState>()((set, get) => ({
  selectedId: null,
  ...NOT_FLYING,
  trueScale: false,
  arrived: false,
  viewRequest: 0,
  hoveredId: null,
  loaded: false,
  eclipse: null,
  // People who have asked their device for reduced motion start time themselves.
  playing: !stillPreferred,
  daysPerSecond: MAP_SPEED,
  select: (id) =>
    set((state) => {
      // The view of everything is a map, and not a place to set off from. The same goes for the
      // way in from there, or a quick second choice would start hours away.
      const inSpace =
        (state.selectedId !== null && state.arrived) || state.flying || state.tripTo !== null
      const isTrip = state.trueScale && inSpace && id !== null && id !== state.selectedId
      if (!isTrip || stillPreferred) return lookAt(id, state)
      // While time stands still, light does not move, so a trip starts time too.
      return { ...NOT_FLYING, tripTo: id, selectedId: null, playing: true }
    }),
  setArrived: () => set({ arrived: true }),
  arrive: () => {
    const { tripTo } = get()
    if (tripTo) set((state) => lookAt(tripTo, state))
  },
  setScale: (trueScale) => {
    setTrueScale(trueScale)
    set((state) => ({
      ...lookAt(state.selectedId ?? state.tripTo ?? state.nearId, state),
      trueScale,
      daysPerSecond: trueScale ? TRAVEL_SPEED : MAP_SPEED,
    }))
  },
  fly: () =>
    set((state) => ({
      ...NOT_FLYING,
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
    // Eclipses play on the map, where the Moon is near enough to see it with the Earth.
    setTrueScale(false)
    // Without motion there is nothing to wait for, so go straight to the deepest moment.
    setClock(stillPreferred ? eclipse.peak : eclipse.start)
    set((state) => ({
      ...NOT_FLYING,
      trueScale: false,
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

/** The planet whose moons are listed, named and given lines: where you are, or are going. */
export const openPlanetId = ({ selectedId, tripTo, nearId }: OrbitalState) =>
  planetIdOf(selectedId ?? tripTo ?? nearId)

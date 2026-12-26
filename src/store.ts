import { create } from 'zustand'
import { planetIdOf, type PlaceId } from './data/bodies'
import { findSmallWorld } from './data/smallWorlds'
import { findCraft, type CraftId } from './data/spacecraft'
import { clock, daysFromMs, setClock } from './lib/clock'
import type { Eclipse } from './lib/eclipses'
import { setCloseUp, setTrueScale } from './lib/scale'
import { loadTracks, momentDays, phaseOf, trackSpan } from './lib/tracks'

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

/** What can be added to the list and the 3D view. One at a time, so that neither gets too full. */
export type Group = 'asteroids' | 'spacecraft'

interface OrbitalState {
  /** The selected body, or null for the view of the whole system. */
  selectedId: PlaceId | null
  /** True when sizes and distances are the real ones. See lib/scale.ts. */
  trueScale: boolean
  /** Where a trip at the speed of light is going, if there is one. Nothing is selected then. */
  tripTo: PlaceId | null
  /** True once the camera has reached the selected body. */
  arrived: boolean
  /** True while the camera slows down in front of it after a trip. */
  arriving: boolean
  /** True while the camera is on its way to something new. Its facts open when the camera stops. */
  factsWait: boolean
  /** Goes up on every request, so choosing the same body again re-centres it. */
  viewRequest: number
  /** The body under the mouse pointer. */
  hoveredId: PlaceId | null
  /** True once the surface maps are here and the bodies are on the page. */
  loaded: boolean
  /** The eclipse on show, if any. The Earth or the Moon is then selected too. */
  eclipse: Eclipse | null
  /** Whether time ran before the eclipse, to go on like that afterwards. */
  playedBefore: boolean
  /** The asteroids or the spacecraft, if they are on show. */
  group: Group | null
  /** True when the paths of the spacecraft did not arrive. */
  groupFailed: boolean
  /** True while a whole mission plays, seen from far away. Its spacecraft is selected then. */
  replay: boolean
  playing: boolean
  daysPerSecond: number
  /** Goes to a body, or to the view of everything. From body to body at true scale, that is a trip. */
  select: (id: PlaceId | null) => void
  /** Ends a trip near its goal. The camera slows down from there, and then the facts open. */
  arrive: () => void
  /** The camera calls this at the end of its flight, or when someone takes hold of it before that. */
  endMove: (arrived: boolean) => void
  setScale: (trueScale: boolean) => void
  hover: (id: PlaceId | null) => void
  setLoaded: () => void
  showEclipse: (eclipse: Eclipse) => void
  setGroup: (group: Group | null) => Promise<void>
  /** Goes to one moment of a mission, and stops time there. */
  showMoment: (id: CraftId, date: string) => void
  /** Plays a mission from its launch, on the map. */
  playMission: (id: CraftId) => void
  setPlaying: (playing: boolean) => void
  setSpeed: (daysPerSecond: number) => void
}

/** The change that makes the camera go straight to a body, or to the view of everything. */
const lookAt = (id: PlaceId | null, state: OrbitalState) => ({
  tripTo: null,
  selectedId: id,
  arrived: false,
  arriving: false,
  // Facts that are open already stay open, such as for another moment of the same mission.
  factsWait: !stillPreferred && (id !== state.selectedId || state.factsWait),
  eclipse: null,
  // At the speed of an eclipse, the planets would seem to stand still.
  ...(state.eclipse && { daysPerSecond: MAP_SPEED, playing: state.playedBefore }),
  replay: false,
  viewRequest: state.viewRequest + 1,
})

/** A moment of a mission. The saved path begins shortly after the launch, so not before that. */
const onPath = (id: CraftId, date: string) => Math.max(momentDays(date), trackSpan(id)[0])

/** Someone who picks one asteroid or spacecraft also gets to see the others. */
const groupWith = (id: PlaceId | null, { group }: OrbitalState): Group | null =>
  findSmallWorld(id) ? 'asteroids' : findCraft(id) ? 'spacecraft' : group

export const useOrbital = create<OrbitalState>()((set, get) => ({
  selectedId: null,
  tripTo: null,
  trueScale: false,
  arrived: false,
  arriving: false,
  factsWait: false,
  viewRequest: 0,
  hoveredId: null,
  loaded: false,
  eclipse: null,
  playedBefore: true,
  group: null,
  groupFailed: false,
  replay: false,
  // People who have asked their device for reduced motion start time themselves.
  playing: !stillPreferred,
  daysPerSecond: MAP_SPEED,
  select: (id) => {
    const craft = findCraft(id)
    // After an old mission it can be a year in which this one has not been launched yet.
    if (craft && id !== get().selectedId && phaseOf(craft, clock.days) === 'waiting') setClock(daysFromMs(Date.now()))
    set((state) => {
      // The view of everything is a map, and not a place to set off from. The same goes for the
      // way in from there, or a quick second choice would start hours away.
      const inSpace = (state.selectedId !== null && state.arrived) || state.arriving || state.tripTo !== null
      const isTrip = state.trueScale && inSpace && id !== null && id !== state.selectedId
      const group = groupWith(id, state)
      if (!isTrip || stillPreferred) return { ...lookAt(id, state), group }
      // While time stands still, light does not move, so a trip starts time too.
      return { tripTo: id, selectedId: null, arriving: false, playing: true, replay: false, group }
    })
  },
  endMove: (arrived) => set({ arrived, arriving: false, factsWait: false }),
  arrive: () => {
    const { tripTo } = get()
    if (tripTo) set((state) => ({ ...lookAt(tripTo, state), arriving: true }))
  },
  setScale: (trueScale) => {
    setTrueScale(trueScale)
    // Everything is built again now, so nobody sees moons and spins go to their real places.
    setClock(clock.days)
    set((state) => ({
      ...lookAt(state.selectedId ?? state.tripTo, state),
      trueScale,
      daysPerSecond: trueScale ? TRAVEL_SPEED : MAP_SPEED,
    }))
  },
  hover: (hoveredId) => set({ hoveredId }),
  setLoaded: () => set({ loaded: true }),
  showEclipse: (eclipse) => {
    // Eclipses play on the map, where the Moon is near enough to see it with the Earth.
    setTrueScale(false)
    // Without motion there is nothing to wait for, so go straight to the deepest moment.
    setClock(stillPreferred ? eclipse.peak : eclipse.start)
    set((state) => ({
      tripTo: null,
      arriving: false,
      factsWait: !stillPreferred,
      trueScale: false,
      replay: false,
      eclipse,
      playedBefore: state.eclipse ? state.playedBefore : state.playing,
      selectedId: eclipse.kind === 'solar' ? 'earth' : 'moon',
      viewRequest: state.viewRequest + 1,
      playing: !stillPreferred,
      daysPerSecond: ECLIPSE_SPEED,
    }))
  },
  setGroup: async (group) => {
    try {
      // The first time, the paths of the spacecraft have to arrive before anything can be drawn.
      if (group === 'spacecraft') await loadTracks()
    } catch {
      set({ groupFailed: true })
      return
    }
    set((state) => {
      const goal = state.selectedId ?? state.tripTo
      // Taking away what the camera looks at would leave it in front of nothing.
      const leaves = findSmallWorld(goal) || findCraft(goal)
      return { ...(leaves && lookAt(null, state)), group, groupFailed: false }
    })
  },
  showMoment: (id, date) => {
    setClock(onPath(id, date))
    set((state) => ({ ...lookAt(id, state), group: 'spacecraft', playing: false }))
  },
  playMission: (id) => {
    const { timeline, replaySpeed } = findCraft(id)!
    // At true scale a mission of years would take hours to watch.
    setTrueScale(false)
    setClock(onPath(id, timeline[0].date))
    set((state) => ({
      ...lookAt(id, state),
      trueScale: false,
      replay: true,
      group: 'spacecraft',
      playing: true,
      daysPerSecond: replaySpeed,
    }))
  },
  setPlaying: (playing) => set({ playing }),
  setSpeed: (daysPerSecond) => set({ daysPerSecond }),
}))

// A whole mission is seen from afar, also when its spacecraft is selected.
useOrbital.subscribe(({ selectedId, replay }) => setCloseUp(replay ? null : selectedId))

/** The planet whose moons are listed, named and given lines: where you are, or are going. */
export const openPlanetId = ({ selectedId, tripTo }: OrbitalState) =>
  planetIdOf(selectedId ?? tripTo)

/** Whether an asteroid is drawn: with all the others, or because a visit to it is on show. */
export const showsSmallWorld = (id: PlaceId) => (state: OrbitalState) => {
  if (state.eclipse) return false
  const goal = state.selectedId ?? state.tripTo
  return state.group === 'asteroids' || goal === id || Boolean(findCraft(goal)?.visits.includes(id as never))
}

export const showsCraft = (state: OrbitalState) => state.group === 'spacecraft' && !state.eclipse

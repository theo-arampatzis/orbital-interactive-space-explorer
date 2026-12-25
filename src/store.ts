import { create } from 'zustand'
import type { BodyId } from './data/bodies'

/** Simulated days that pass in one real second. */
export const SPEEDS = [
  { daysPerSecond: 1 / 24, label: '1 hour/s' },
  { daysPerSecond: 1, label: '1 day/s' },
  { daysPerSecond: 10, label: '10 days/s' },
  { daysPerSecond: 100, label: '100 days/s' },
]

interface OrbitalState {
  /** The selected body, or null for the view of the whole system. */
  selectedId: BodyId | null
  /** Goes up on every request, so choosing the same body again re-centres it. */
  viewRequest: number
  playing: boolean
  daysPerSecond: number
  select: (id: BodyId | null) => void
  setPlaying: (playing: boolean) => void
  setSpeed: (daysPerSecond: number) => void
}

export const useOrbital = create<OrbitalState>()((set) => ({
  selectedId: null,
  viewRequest: 0,
  // People who have asked their device for reduced motion start time themselves.
  playing: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  daysPerSecond: 10,
  select: (id) => set((state) => ({ selectedId: id, viewRequest: state.viewRequest + 1 })),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (daysPerSecond) => set({ daysPerSecond }),
}))

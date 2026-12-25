import { create } from 'zustand'
import type { BodyId } from './data/bodies'

interface OrbitalState {
  /** The selected body, or null for the view of the whole system. */
  selectedId: BodyId | null
  /** Goes up on every request, so choosing the same body again re-centres it. */
  viewRequest: number
  select: (id: BodyId | null) => void
}

export const useOrbital = create<OrbitalState>()((set) => ({
  selectedId: null,
  viewRequest: 0,
  select: (id) => set((state) => ({ selectedId: id, viewRequest: state.viewRequest + 1 })),
}))

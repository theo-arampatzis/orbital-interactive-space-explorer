import { Vector3 } from 'three'
import type { PlaceId } from '../data/bodies'
import type { CraftId, Spacecraft } from '../data/spacecraft'
import { daysFromMs } from './clock'
import { KM_PER_AU, toScene } from './orbit'

// Where the spacecraft are. JPL works that out from radio signals, and scripts/fetch-jpl.mjs saves
// it as a list of moments: where a craft was, and how fast it went. In between, this file draws
// the one smooth curve that has the right place and speed at both ends.

/** The minutes since the start, then three numbers for the place and three for the change of place per day. */
const NUMBERS = 7
/** Near a planet, places are in millions of km from it. Elsewhere they are in au from the Sun. */
const UNIT_KM = 1e6

interface Leg {
  around: PlaceId
  from: number
  to: number
  samples: Float32Array
}

const MINUTES_PER_DAY = 1440

type Saved = Record<CraftId, { around: string; from: number; data: string }[]>

const tracks = new Map<CraftId, Leg[]>()

function decode(text: string): Float32Array {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0))
  return new Float32Array(bytes.buffer)
}

/** Reads saved paths. The app calls loadTracks instead, and the tests call this. */
export function setTracks(saved: Saved) {
  for (const [id, legs] of Object.entries(saved)) {
    tracks.set(
      id as CraftId,
      legs.map(({ around, from, data }) => {
        const samples = decode(data)
        const to = from + samples[samples.length - NUMBERS] / MINUTES_PER_DAY
        return { around: around as PlaceId, from, to, samples }
      }),
    )
  }
}

/** Fetches the paths the first time somebody wants to see a spacecraft. They are a large file. */
export async function loadTracks() {
  if (tracks.size > 0) return
  const { default: saved } = await import('../data/saved/tracks.json')
  setTracks(saved as Saved)
}

export const momentDays = (date: string) =>
  daysFromMs(Date.parse(date.includes('T') ? `${date}Z` : `${date}T12:00Z`))

/** The first and last day of a path. */
export function trackSpan(id: CraftId): [from: number, to: number] {
  const legs = tracks.get(id)
  return legs ? [legs[0].from, legs[legs.length - 1].to] : [0, 0]
}

/** The days on which a path has samples. A line through these follows the path closely. */
export function trackDays(id: CraftId): { around: PlaceId; days: number[] }[] {
  return (tracks.get(id) ?? []).map(({ around, from, samples }) => ({
    around,
    days: Array.from({ length: samples.length / NUMBERS }, (_, i) => from + samples[i * NUMBERS] / MINUTES_PER_DAY),
  }))
}

export type Phase = 'waiting' | 'flying' | 'over'

/** Before launch, on its way, or after the end of its path. Craft that leave us never end. */
export function phaseOf({ id, endsAt }: Spacecraft, days: number): Phase {
  const [from, to] = trackSpan(id)
  if (days < from) return 'waiting'
  return days > to && endsAt ? 'over' : 'flying'
}

/** What a craft's place is measured from. The answer is filled in again on every call. */
const answer = { around: 'sun' as PlaceId, km: new Vector3() }

/** Where a craft is, in km from a planet or the Sun, in scene directions. Use it before the next call. */
export function trackPlace({ id, stays }: Spacecraft, days: number): typeof answer {
  const stay = stays?.find(({ from, to }) => days >= momentDays(from) && days <= momentDays(to))
  if (stay) {
    answer.around = stay.at
    answer.km.set(0.6, 0.45, 0.66).setLength(stay.km)
    return answer
  }

  const legs = tracks.get(id)!
  const leg = legs.find(({ to }) => days <= to) ?? legs[legs.length - 1]
  const { samples } = leg
  const minutes = (days - leg.from) * MINUTES_PER_DAY
  // The last sample that is not later than this day, found by halving the list again and again.
  let low = 0
  let high = samples.length / NUMBERS - 2
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (samples[middle * NUMBERS] <= minutes) low = middle
    else high = middle - 1
  }
  const a = low * NUMBERS
  const b = a + NUMBERS
  const span = (samples[b] - samples[a]) / MINUTES_PER_DAY
  const part = (minutes - samples[a]) / MINUTES_PER_DAY / span
  const at = (axis: number) => {
    // Past the end, straight on at the last speed.
    if (part > 1) return samples[b + axis] + samples[b + axis + 3] * (part - 1) * span
    const back = 1 - part
    return (
      (1 + 2 * part) * back * back * samples[a + axis] +
      part * back * back * span * samples[a + axis + 3] +
      part * part * (3 - 2 * part) * samples[b + axis] -
      part * part * back * span * samples[b + axis + 3]
    )
  }
  answer.around = leg.around
  toScene(at(1), at(2), at(3), answer.km).multiplyScalar(leg.around === 'sun' ? KM_PER_AU : UNIT_KM)
  return answer
}

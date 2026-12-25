import type { Vector3 } from 'three'
import type { OrbitElements } from '../data/bodies'
import saved from '../data/saved/ovals.json'
import type { SmallWorld, SmallWorldId } from '../data/smallWorlds'
import { orbitPosition } from './orbit'

/** The day an oval is right for, then its size, stretch, tilt, node, closest point and place on it. */
type Row = number[]

const DAYS_PER_CENTURY = 36_525
/** How far something 1 au from the Sun goes in a day, in degrees. */
const DEGREES_PER_DAY = 0.9856076686

/** One of JPL's ovals in the form that lib/orbit.ts takes for the planets. */
function toOrbit([day, size, stretch, tilt, node, closest, place]: Row): OrbitElements {
  // Kepler's third law: the bigger the orbit, the longer the year.
  const perDay = DEGREES_PER_DAY / size ** 1.5
  return {
    semiMajorAxisAu: [size, 0],
    eccentricity: [stretch, 0],
    inclinationDeg: [tilt, 0],
    nodeLongitudeDeg: [node, 0],
    perihelionLongitudeDeg: [node + closest, 0],
    meanLongitudeDeg: [node + closest + place - perDay * day, perDay * DAYS_PER_CENTURY],
  }
}

const ovals = new Map(
  Object.entries(saved as Record<SmallWorldId, Row[]>).map(([id, rows]) => [
    id,
    rows.map((row) => ({ day: row[0], orbit: toOrbit(row) })),
  ]),
)

/**
 * The oval of an asteroid or dwarf planet on a date. The planets keep pulling it a little to the
 * side, so JPL gives a new oval every few years. This picks the nearest one in time.
 */
export function ovalOf({ id }: SmallWorld, days: number): OrbitElements {
  const all = ovals.get(id)!
  let best = all[0]
  for (const oval of all) {
    if (Math.abs(oval.day - days) < Math.abs(best.day - days)) best = oval
  }
  return best.orbit
}

/** Where it really is, in au from the Sun and in scene directions. */
export const smallWorldPosition = (world: SmallWorld, days: number, result?: Vector3) =>
  orbitPosition(ovalOf(world, days), days, result)

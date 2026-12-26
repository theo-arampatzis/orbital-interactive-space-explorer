import type { Vector3 } from 'three'
import type { Drifting, OrbitElements } from '../data/bodies'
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

/** Ovals closer together than this have a sudden bend between them, such as Apophis at the Earth in 2029. */
const SUDDEN_DAYS = 100

/** The short way from one angle to another, in degrees. */
const shortWay = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180

/** An orbit that is the first oval on its day, the second on its own, and changes evenly in between. */
function between(from: Row, to: Row): OrbitElements {
  const [a, b] = [toOrbit(from), toOrbit(to)]
  const centuries = (to[0] - from[0]) / DAYS_PER_CENTURY
  const drift = (start: number, change: number): Drifting => {
    const perCentury = change / centuries
    return [start - (perCentury * from[0]) / DAYS_PER_CENTURY, perCentury]
  }
  const angle = (key: 'inclinationDeg' | 'nodeLongitudeDeg' | 'perihelionLongitudeDeg') =>
    drift(a[key][0], shortWay(a[key][0], b[key][0]))
  const placeOn = ({ meanLongitudeDeg: [start, perCentury] }: OrbitElements, day: number) =>
    start + (perCentury * day) / DAYS_PER_CENTURY
  // How far it goes in all: whole turns by the average speed, and then exactly to the second place.
  const start = placeOn(a, from[0])
  const rough = ((a.meanLongitudeDeg[1] + b.meanLongitudeDeg[1]) / 2) * centuries
  return {
    semiMajorAxisAu: drift(a.semiMajorAxisAu[0], b.semiMajorAxisAu[0] - a.semiMajorAxisAu[0]),
    eccentricity: drift(a.eccentricity[0], b.eccentricity[0] - a.eccentricity[0]),
    inclinationDeg: angle('inclinationDeg'),
    nodeLongitudeDeg: angle('nodeLongitudeDeg'),
    perihelionLongitudeDeg: angle('perihelionLongitudeDeg'),
    meanLongitudeDeg: drift(start, rough + shortWay(start + rough, placeOn(b, to[0]))),
  }
}

/** The orbits of one body, one after the other, each with the last day it is for. */
function orbitsOf(rows: Row[]) {
  const orbits = [{ until: rows[0][0], orbit: toOrbit(rows[0]) }]
  for (let i = 1; i < rows.length; i++) {
    const [from, to] = [rows[i - 1], rows[i]]
    if (to[0] - from[0] > SUDDEN_DAYS) orbits.push({ until: to[0], orbit: between(from, to) })
    else {
      orbits.push({ until: (from[0] + to[0]) / 2, orbit: toOrbit(from) })
      orbits.push({ until: to[0], orbit: toOrbit(to) })
    }
  }
  orbits.push({ until: Infinity, orbit: toOrbit(rows[rows.length - 1]) })
  return orbits
}

const ovals = new Map(
  Object.entries(saved as Record<SmallWorldId, Row[]>).map(([id, rows]) => [id, orbitsOf(rows)]),
)

/**
 * The oval of an asteroid or dwarf planet on a date. The planets keep pulling it a little to the
 * side, so JPL gives a new oval every few years. In between, one changes evenly into the next, so
 * that nothing jumps.
 */
export function ovalOf({ id }: SmallWorld, days: number): OrbitElements {
  const all = ovals.get(id)!
  let i = 0
  while (days > all[i].until) i++
  return all[i].orbit
}

/** Where it really is, in au from the Sun and in scene directions. */
export const smallWorldPosition = (world: SmallWorld, days: number, result?: Vector3) =>
  orbitPosition(ovalOf(world, days), days, result)

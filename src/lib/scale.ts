import { Vector3 } from 'three'
import {
  PLANETS,
  findBody,
  moonsOf,
  type BodyId,
  type Moon,
  type Planet,
  type PlanetId,
  type Star,
} from '../data/bodies'
import { meridianAngle, sharedAxisTilt, skyDirection } from './axis'
import { LimitedTime, clock, steadyDays } from './clock'
import { moonOrbitPole, moonVector } from './moon'
import { KM_PER_AU, orbitPosition } from './orbit'

// At true scale the planets would be invisible specks: the Earth is about
// 11,700 of its own diameters away from the Sun. So sizes and distances each get
// their own scale. Raising a number to a power below 1 shrinks large values
// far more than small ones, and never changes their order.
//
// The other choice is true scale, where one unit is one km and nothing is changed at all.

let trueScale = false
/** Everything below follows this. The store sets it, and has the 3D scene built again. */
export function setTrueScale(on: boolean) {
  trueScale = on
}
export const isTrueScale = () => trueScale

const EARTH_DIAMETER_KM = 12_756

/** Real diameter in km to sphere radius in scene units. The Earth is 0.6. */
export function sceneRadius(diameterKm: number): number {
  if (trueScale) return diameterKm / 2
  return 0.6 * (diameterKm / EARTH_DIAMETER_KM) ** 0.45
}

/** Real distance in au to distance from the Sun in scene units. The Earth is 16.5. */
export function sceneDistance(distanceAu: number): number {
  if (trueScale) return distanceAu * KM_PER_AU
  return 16.5 * distanceAu ** 0.42
}

/** Moves a real place in au to its place in the scene. The direction stays exact. */
export function compress(position: Vector3): Vector3 {
  return position.setLength(sceneDistance(position.length()))
}

/** Where a planet is in the scene, a number of days after noon on 1 January 2000. */
export function planetPosition(planet: Planet, days: number, result = new Vector3()): Vector3 {
  return compress(orbitPosition(planet.orbit, days, result))
}

/**
 * Real distance from a planet to a scene distance. It starts from the planet's surface, or
 * the outer edge of its rings, so that no moon ends up inside. The scale is a strong one:
 * at anything near true scale, our Moon's orbit would reach past Venus on this map.
 */
export function sceneMoonDistance(planet: Planet, distanceKm: number): number {
  if (trueScale) return distanceKm
  const edgeKm = planet.ring?.outerRadiusKm ?? planet.diameterKm / 2
  return edgeKm * planetScale(planet) * (distanceKm / edgeKm) ** 0.18
}

/** Scene units per km on a planet. Its rings and moons have the same scale as the planet. */
export function planetScale(planet: Planet): number {
  return sceneRadius(planet.diameterKm) / (planet.diameterKm / 2)
}

/** The radius of any body in the scene. Moons are in true proportion to their own planet. */
export function bodyRadius(body: Star | Planet | Moon): number {
  if (!('planetId' in body)) return sceneRadius(body.diameterKm)
  return (body.diameterKm / 2) * planetScale(planetOf(body))
}

const planetOfMoon = new Map(
  PLANETS.flatMap((planet) => moonsOf(planet.id).map((moon) => [moon.id, planet] as const)),
)
export const planetOf = (moon: Moon): Planet => planetOfMoon.get(moon.id)!

/** From a planet to its moon in the scene. */
export function moonOffset(moon: Moon, days: number, result = new Vector3()): Vector3 {
  const steady = steadyDays(days)
  if (moon.axis) {
    // The moon's longitude 0 faces the planet, so the moon is the opposite way from there.
    const angle = meridianAngle(moon.axis, steady) + Math.PI
    result.set(Math.cos(angle), 0, -Math.sin(angle)).applyQuaternion(sharedAxisTilt(moon.axis))
    result.multiplyScalar(moon.distanceKm)
  } else {
    moonVector(steady, result)
  }
  return result.setLength(sceneMoonDistance(planetOf(moon), result.length()))
}

/** The direction square to a moon's orbit. */
export function moonOrbitUp(moon: Moon, days: number, result = new Vector3()): Vector3 {
  if (!moon.axis) return moonOrbitPole(steadyDays(days), result)
  return skyDirection(moon.axis.poleRaDeg, moon.axis.poleDecDeg, result)
}

/**
 * The time each planet's moons run on. Io goes around in under two days, so at 10 days per
 * second it would only flicker. The limit lets the fastest moon of a planet go around once in
 * 2.5 seconds, and slows its other moons by just as much, so they keep their rhythm.
 */
const moonTimes = new Map(
  PLANETS.map((planet) => {
    const periods = moonsOf(planet.id).map((moon) => moon.orbitalPeriodDays)
    return [planet.id, new LimitedTime(Math.min(...periods) * 0.4)]
  }),
)
export const moonDays = (planetId: PlanetId) => moonTimes.get(planetId)!.days

/** Where any body is drawn now. The Sun, and the whole system, stay at the centre. */
export function shownPosition(id: BodyId | null, result = new Vector3()): Vector3 {
  const body = findBody(id)
  if (!body || body.id === 'sun') return result.set(0, 0, 0)
  if (!('planetId' in body)) return planetPosition(body as Planet, clock.days, result)
  moonOffset(body, moonDays(body.planetId), fromPlanet)
  return planetPosition(planetOf(body), clock.days, result).add(fromPlanet)
}
const fromPlanet = new Vector3()

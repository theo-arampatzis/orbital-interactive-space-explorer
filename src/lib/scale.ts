import { Vector3 } from 'three'
import { PLANETS, type BodyId, type Planet } from '../data/bodies'
import { orbitPosition } from './orbit'

// At true scale the planets would be invisible specks: the Earth is about
// 11,700 of its own diameters away from the Sun. So sizes and distances each get
// their own scale. Raising a number to a power below 1 shrinks large values
// far more than small ones, and never changes their order.

const EARTH_DIAMETER_KM = 12_756

/** Real diameter in km to sphere radius in scene units. The Earth is 0.6. */
export function sceneRadius(diameterKm: number): number {
  return 0.6 * (diameterKm / EARTH_DIAMETER_KM) ** 0.45
}

/** Real distance in au to distance from the Sun in scene units. The Earth is 11. */
export function sceneDistance(distanceAu: number): number {
  return 11 * distanceAu ** 0.42
}

/** Moves a real place in au to its place in the scene. The direction stays exact. */
export function compress(position: Vector3): Vector3 {
  return position.setLength(sceneDistance(position.length()))
}

/** Where a planet is in the scene, a number of days after noon on 1 January 2000. */
export function planetPosition(planet: Planet, days: number, result = new Vector3()): Vector3 {
  return compress(orbitPosition(planet.orbit, days, result))
}

/** Where any body is at that time. The Sun, and the whole system, stay at the centre. */
export function bodyPosition(id: BodyId | null, days: number): Vector3 {
  const planet = PLANETS.find((p) => p.id === id)
  return planet ? planetPosition(planet, days) : new Vector3()
}

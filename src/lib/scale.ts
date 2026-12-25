import { MathUtils, Vector3 } from 'three'
import { PLANETS, type BodyId, type Planet } from '../data/bodies'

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

/**
 * Where a planet is, a number of days after noon on 1 January 2000. It goes
 * around at its average speed, anticlockwise when seen from above (+Y).
 */
export function planetPosition(planet: Planet, days: number, result = new Vector3()): Vector3 {
  const degrees = planet.longitudeDeg + (planet.longitudeRateDegPerCentury * days) / 36_525
  const angle = MathUtils.degToRad(degrees % 360)
  const distance = sceneDistance(planet.distanceAu)
  return result.set(Math.cos(angle) * distance, 0, -Math.sin(angle) * distance)
}

/** Where any body is at that time. The Sun, and the whole system, stay at the centre. */
export function bodyPosition(id: BodyId | null, days: number): Vector3 {
  const planet = PLANETS.find((p) => p.id === id)
  return planet ? planetPosition(planet, days) : new Vector3()
}

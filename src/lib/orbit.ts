import { MathUtils, Vector3 } from 'three'
import type { Drifting, OrbitElements } from '../data/bodies'

const DAYS_PER_CENTURY = 36_525
export const KM_PER_AU = 149_597_870.7

/**
 * Astronomers' directions to the 3D scene's. In astronomy z points up from the plane of
 * the Earth's orbit. In Three.js y points up, so the axes change places.
 */
export function toScene(x: number, y: number, z: number, result = new Vector3()): Vector3 {
  return result.set(x, z, -y)
}

/**
 * Kepler's equation. A planet is fast near the Sun and slow far from it. `meanAnomaly` is the
 * angle it would have at a steady speed. This finds the angle that gives its real place on
 * the oval. No formula solves it directly, so it starts with a guess and improves it.
 * All angles are in radians.
 */
export function solveKepler(meanAnomaly: number, eccentricity: number): number {
  let angle = meanAnomaly + eccentricity * Math.sin(meanAnomaly)
  for (let i = 0; i < 10; i++) {
    const error = angle - eccentricity * Math.sin(angle) - meanAnomaly
    const step = error / (1 - eccentricity * Math.cos(angle))
    angle -= step
    if (Math.abs(step) < 1e-10) break
  }
  return angle
}

const valueAt = (drifting: Drifting, centuries: number) => drifting[0] + drifting[1] * centuries
const angleAt = (drifting: Drifting, centuries: number) =>
  MathUtils.degToRad(valueAt(drifting, centuries) % 360)

/**
 * The numbers `elementsAt` worked out last. Every planet needs them in every frame, so they go
 * into this one object again and again. New objects would soon have to be cleaned up by the
 * browser, and that can make the picture stutter.
 */
const elements = {
  size: 0,
  eccentricity: 0,
  inclination: 0,
  node: 0,
  /** From the node to the closest point, measured along the orbit. */
  perihelionFromNode: 0,
  meanAnomaly: 0,
}

/** The orbit's numbers for one date, with angles in radians. Use them before the next call. */
function elementsAt(orbit: OrbitElements, days: number) {
  const centuries = days / DAYS_PER_CENTURY
  const perihelion = angleAt(orbit.perihelionLongitudeDeg, centuries)
  elements.size = valueAt(orbit.semiMajorAxisAu, centuries)
  elements.eccentricity = valueAt(orbit.eccentricity, centuries)
  elements.inclination = angleAt(orbit.inclinationDeg, centuries)
  elements.node = angleAt(orbit.nodeLongitudeDeg, centuries)
  elements.perihelionFromNode = perihelion - elements.node
  elements.meanAnomaly = angleAt(orbit.meanLongitudeDeg, centuries) - perihelion
  return elements
}

/** The point of the oval at one angle, in au from the Sun and in scene directions. */
function pointOnOrbit(
  { size, eccentricity, inclination, node, perihelionFromNode }: typeof elements,
  angle: number,
  result: Vector3,
): Vector3 {
  // Flat on the page: the Sun at 0, 0 and the closest point to the right.
  const x = size * (Math.cos(angle) - eccentricity)
  const y = size * Math.sqrt(1 - eccentricity ** 2) * Math.sin(angle)
  // Turn the closest point to its place, tilt the orbit, then turn the tilt to its place.
  const along = x * Math.cos(perihelionFromNode) - y * Math.sin(perihelionFromNode)
  const across = x * Math.sin(perihelionFromNode) + y * Math.cos(perihelionFromNode)
  const flat = across * Math.cos(inclination)
  return toScene(
    along * Math.cos(node) - flat * Math.sin(node),
    along * Math.sin(node) + flat * Math.cos(node),
    across * Math.sin(inclination),
    result,
  )
}

/** Where a planet really is, in au from the Sun, some days after noon on 1 January 2000. */
export function orbitPosition(orbit: OrbitElements, days: number, result = new Vector3()): Vector3 {
  const { meanAnomaly, eccentricity } = elementsAt(orbit, days)
  return pointOnOrbit(elements, solveKepler(meanAnomaly, eccentricity), result)
}

/** The whole oval as a closed line of points, in au. */
export function orbitOutline(orbit: OrbitElements, days: number, segments: number): Vector3[] {
  elementsAt(orbit, days)
  return Array.from({ length: segments + 1 }, (_, i) =>
    pointOnOrbit(elements, (i / segments) * Math.PI * 2, new Vector3()),
  )
}

/**
 * The same oval for true scale. Straight pieces of equal length would cut the corner by more than
 * the width of a planet. So the points crowd together where the planet is, and they are measured
 * from there, because the graphics card has only about seven digits for each number.
 */
export function orbitOutlineFrom(orbit: OrbitElements, days: number, half: number) {
  elementsAt(orbit, days)
  const start = solveKepler(elements.meanAnomaly, elements.eccentricity)
  const origin = pointOnOrbit(elements, start, new Vector3())
  const points = Array.from({ length: 2 * half + 1 }, (_, i) => {
    const part = i / half - 1
    // The third power makes the steps small near 0. The rest keeps them from getting too small:
    // pieces shorter than the line is wide would show as a row of beads.
    const angle = Math.PI * (0.997 * part ** 3 + 0.003 * part)
    return pointOnOrbit(elements, start + angle, new Vector3()).sub(origin)
  })
  return { origin, points }
}

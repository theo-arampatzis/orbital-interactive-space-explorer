import { MathUtils, Vector3 } from 'three'
import type { BodyId } from '../data/bodies'

/** The nearest that the camera may come to the middle of a body. */
export const closestTo = (radius: number) => radius * 1.2 + 0.03

/** Flying stops a little further out, or the ground would fill the whole picture. */
export const flightLimit = (radius: number) => radius * 1.5 + 0.03

/**
 * The speed at full push, in scene units per second, from the distance to the nearest ground.
 * Between the planets it is fast. Close to one it is slow, so there is time to look and to turn.
 */
export function cruiseSpeed(distance: number): number {
  return MathUtils.clamp(distance * 0.8, 0.25, 40)
}

/** How far around a body counts as near it. The Sun is so large that it gets less. */
export const reachOfRadius = (id: BodyId, radius: number) => radius * (id === 'sun' ? 3 : 16)

/** The same for the body you take off from, so that it does not leave you behind at once. */
export const reachAtTakeOff = (distance: number, radius: number) => Math.min(distance * 1.6, radius * 60)

/**
 * How much a moving body takes the camera along. Near it the answer is 1, so it seems to stand
 * still beside you. At the end of its reach it is 0. In between it fades, so there is no jolt.
 */
export function carriedShare(distance: number, reach: number): number {
  return 1 - MathUtils.smoothstep(distance, reach * 0.66, reach)
}

/** Moves a point that is inside a body, or too close to it, straight out. */
export function keepOutside(point: Vector3, centre: Vector3, closest: number): Vector3 {
  const distance = point.distanceTo(centre)
  if (distance >= closest) return point
  // In the very middle every way out is as good as another.
  if (distance === 0) return point.set(centre.x, centre.y + closest, centre.z)
  return point.sub(centre).setLength(closest).add(centre)
}

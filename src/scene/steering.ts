import { MathUtils, Quaternion, Vector3 } from 'three'
import type { BodyId } from '../data/bodies'
import { isTrueScale } from '../lib/scale'

/** The nearest that the camera may come to the middle of a body. */
export const closestTo = (radius: number) => radius * 1.2 + 0.03

/** Flying stops a little further out, or the ground would fill the whole picture. */
export const flightLimit = (radius: number) => radius * 1.5 + 0.03

/**
 * The speed at full push, in scene units per second, from the distance to the nearest ground.
 * Between the planets it is fast. Close to one it is slow, so there is time to look and to turn.
 */
export function cruiseSpeed(distance: number): number {
  if (isTrueScale()) return distance * 0.8
  return MathUtils.clamp(distance * 0.8, 0.25, 40)
}

/** How far around a body counts as near it. The Sun is so large that it gets less. */
export function reachOfRadius(id: BodyId, radius: number): number {
  // At true scale there is far more room. Our Moon is 60 Earth radii away.
  if (isTrueScale()) return radius * (id === 'sun' ? 10 : 100)
  return radius * (id === 'sun' ? 3 : 16)
}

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

/** In each second a trip covers up to this many times the distance to the ground, or to its end. */
const HASTE = 2.5

/**
 * The speed of a trip at true scale, in km per second in front of the screen. Out in space it is as
 * fast as light, which is `limit`. It gets up to that and slows down again gently.
 */
export function tripSpeed(toGo: number, toGround: number, limit: number): number {
  return Math.min(toGo * HASTE, toGround * HASTE, limit)
}

/** A trip passes a body at this many radii from its middle. */
const CLEARANCE = 1.5
const along = new Vector3()
const aside = new Vector3()

/**
 * Bends a trip around a body in the way. `aim` is the place to go to. If the straight line to it
 * passes too close to the body, `aim` moves to a point beside the body instead.
 */
export function steerPast(from: Vector3, aim: Vector3, centre: Vector3, radius: number): Vector3 {
  along.copy(aim).sub(from)
  const length = along.length()
  if (length === 0) return aim
  along.divideScalar(length)
  const ahead = aside.copy(centre).sub(from).dot(along)
  if (ahead <= 0 || ahead >= length) return aim
  // From the middle of the body to the nearest point of the line.
  aside.copy(from).addScaledVector(along, ahead).sub(centre)
  if (aside.length() >= radius * CLEARANCE) return aim
  // Straight through the middle: any side will do.
  if (aside.lengthSq() < radius * radius * 1e-6) aside.set(-along.z, 0.5, along.x).cross(along)
  return aim.copy(centre).addScaledVector(aside.normalize(), radius * CLEARANCE * 1.1)
}

const turn = new Quaternion()

/**
 * A place on the way from one point to another, both measured from the thing to zoom in on. The
 * distance changes by the same factor in each step, such as ten times nearer, and then again.
 */
export function zoomBetween(from: Vector3, to: Vector3, part: number, result: Vector3): Vector3 {
  const start = from.length()
  const end = to.length()
  if (start === 0 || end === 0) return result.lerpVectors(from, to, part)
  along.copy(from).divideScalar(start)
  aside.copy(to).divideScalar(end)
  turn.setFromUnitVectors(along, aside)
  const distance = start * (end / start) ** part
  return result.copy(along).applyQuaternion(turn.slerp(STRAIGHT, 1 - part)).multiplyScalar(distance)
}
const STRAIGHT = new Quaternion()

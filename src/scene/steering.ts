import { Quaternion, Vector3 } from 'three'

/** The nearest that the camera may come to the middle of a body. */
export const closestTo = (radius: number) => radius * 1.2 + 0.03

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

/** The arrival, from the first sight of a body to standing still in front of it. */
export const ARRIVAL_SECONDS = 4.5
/** The most that an arrival can begin with, or it would go too far and come back. */
const STEEPEST = 3

/**
 * The speed at which an arrival has to begin, to take its full time. A trip gets no faster than
 * this, and becomes an arrival once it is this fast. `view` is how far away to stop.
 */
export const arrivalSpeed = (distance: number, view: number) =>
  (STEEPEST * distance * Math.log(distance / view)) / ARRIVAL_SECONDS

/**
 * How far along something is that begins at a given speed and comes to rest gently. `start` is 0 to
 * begin at rest, and 1 for the speed that would get there in time if it stayed the same.
 */
export function comeToRest(progress: number, start: number): number {
  const pace = Math.min(Math.max(start, 0), STEEPEST)
  const rest = 1 - progress
  return pace * progress * rest * rest + progress * progress * (3 - 2 * progress)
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
 * `turned` is how much of the way around that thing is done, if it is not the same part.
 */
export function zoomBetween(from: Vector3, to: Vector3, part: number, result: Vector3, turned = part): Vector3 {
  const start = from.length()
  const end = to.length()
  if (start === 0 || end === 0) return result.lerpVectors(from, to, part)
  along.copy(from).divideScalar(start)
  aside.copy(to).divideScalar(end)
  turn.setFromUnitVectors(along, aside)
  const distance = start * (end / start) ** part
  return result.copy(along).applyQuaternion(turn.slerp(STRAIGHT, 1 - turned)).multiplyScalar(distance)
}
const STRAIGHT = new Quaternion()

/**
 * The direction to look in, part of the way from one to another. It turns level, like a head does:
 * the short way round to the left or right, and evenly up or down.
 */
export function turnBetween(from: Vector3, to: Vector3, part: number, result: Vector3): Vector3 {
  const heading = Math.atan2(from.x, from.z)
  const around = Math.atan2(to.x, to.z) - heading
  const short = Math.atan2(Math.sin(around), Math.cos(around))
  const height = (direction: Vector3) => Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
  const start = height(from)
  const up = start + (height(to) - start) * part
  const level = Math.cos(up)
  const angle = heading + short * part
  return result.set(Math.sin(angle) * level, Math.sin(up), Math.cos(angle) * level)
}

import { Vector3 } from 'three'
import { planetIdOf, type BodyId } from '../data/bodies'
import { bodiesOnScreen, type BodyOnScreen } from './bodiesOnScreen'
import { reachOfRadius } from './steering'

export interface Nearest {
  id: BodyId | null
  /** The middle of the body, its radius, and how far away its ground is. */
  position: Vector3
  radius: number
  distance: number
}

const place = new Vector3()

/** Finds the body whose ground is nearest to a point, and fills in `result`. */
export function findNearest(point: Vector3, result: Nearest): Nearest {
  result.id = null
  result.distance = Infinity
  bodiesOnScreen.forEach((body: BodyOnScreen) => {
    const distance = body.place.getWorldPosition(place).distanceTo(point) - body.radius
    if (distance >= result.distance) return
    result.id = body.id
    result.distance = distance
    result.radius = body.radius
    result.position.copy(place)
  })
  return result
}

/** Where you took off. It counts as near for longer, because a visit can stand far back. */
export interface Home {
  id: BodyId | null
  reach: number
}

/** How far from its middle a planet, or the Sun, counts as near. Its moons then get names and lines. */
export function reachOf(body: BodyOnScreen, home: Home): number {
  const usual = reachOfRadius(body.id, body.radius)
  return body.id === home.id ? Math.max(usual, home.reach) : usual
}

/**
 * The planet, or the Sun, that a point is near. This is not always the body with the nearest
 * ground: some way off a small planet, the big Sun can be nearer.
 */
export function neighbourhoodOf(point: Vector3, home: Home): BodyOnScreen | null {
  let found: BodyOnScreen | null = null
  let first = Infinity
  bodiesOnScreen.forEach((body: BodyOnScreen) => {
    if (planetIdOf(body.id) !== body.id) return
    const distance = body.place.getWorldPosition(place).distanceTo(point)
    if (distance >= reachOf(body, home)) return
    // Where you took off comes first, then the nearest planet, and the huge Sun last.
    const rank = body.id === home.id ? -1 : body.id === 'sun' ? Infinity : distance
    if (found && rank >= first) return
    found = body
    first = rank
  })
  return found
}

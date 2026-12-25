import { Vector3 } from 'three'
import type { BodyId } from '../data/bodies'
import { bodiesOnScreen, type BodyOnScreen } from './bodiesOnScreen'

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

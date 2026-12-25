import { Vector3 } from 'three'
import type { PlaceId } from '../data/bodies'
import { findCraft } from '../data/spacecraft'
import { bodiesOnScreen, type BodyOnScreen } from './bodiesOnScreen'

export interface Nearest {
  id: PlaceId | null
  /** The middle of the body, its radius, and how far away its ground is. */
  position: Vector3
  radius: number
  distance: number
}

const place = new Vector3()

/** Finds the body whose ground is nearest to a point, and fills in `result`. Spacecraft count or not. */
export function findNearest(point: Vector3, result: Nearest, withCraft = true): Nearest {
  result.id = null
  result.distance = Infinity
  bodiesOnScreen.forEach((body: BodyOnScreen) => {
    if (!withCraft && findCraft(body.id)) return
    const distance = body.place.getWorldPosition(place).distanceTo(point) - body.radius
    if (distance >= result.distance) return
    result.id = body.id
    result.distance = distance
    result.radius = body.radius
    result.position.copy(place)
  })
  return result
}

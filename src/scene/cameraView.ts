import { Vector2, Vector3 } from 'three'
import { SUN, findBody, moonsOf, type BodyId, type Moon, type Planet } from '../data/bodies'
import { sharedAxisTilt } from '../lib/axis'
import type { ClearArea } from '../lib/clearArea'
import { placeToVector, type Eclipse } from '../lib/eclipses'
import { bodyRadius, isTrueScale, sceneDistance, sceneMoonDistance, sceneRadius, shownPosition } from '../lib/scale'
import { closestTo } from './steering'

const OVERVIEW_DIRECTION = new Vector3(-0.34, 0.58, 0.94).normalize()
// Seen from higher up, the orbits fill a tall screen better.
const TALL_OVERVIEW_DIRECTION = new Vector3(0.46, 1, 0.55).normalize()
/** How far back that is, and the farthest anyone can go, as parts of the size of the system. */
const OVERVIEW_DISTANCE = 1.77
const FARTHEST = 6.1
/** Neptune's distance from the Sun, in au. */
const SYSTEM_AU = 30.07
export const maxDistance = () => sceneDistance(SYSTEM_AU) * FARTHEST
/** The near half of the orbits looks larger, so the picture moves up by this part of its height. */
const OVERVIEW_RAISE = 0.045
const UP = new Vector3(0, 1, 0)
/** Rings are seen from at least this far above their plane. 0 is edge-on, 1 is from the pole. */
const RING_OPENING = 0.36

export interface View {
  /** The body this view travels with. The two points below are measured from it. */
  bodyId: BodyId | null
  target: Vector3
  position: Vector3
  minDistance: number
  /** How far to slide the picture, in pixels, to centre it between the panels. */
  shift: Vector2
}

/** Works out where the camera should stand to look at a body, or at everything. */
export function viewOf(
  id: BodyId | null,
  eclipse: Eclipse | null,
  screenHeight: number,
  clear: ClearArea,
): View {
  const tall = clear.width < clear.height
  const overview = tall ? TALL_OVERVIEW_DIRECTION : OVERVIEW_DIRECTION

  if (id === null) {
    // In a narrow space stand further back, so that Neptune's orbit still fits.
    const fit = (Math.max(1, (1.4 * clear.height) / clear.width) * screenHeight) / clear.height
    return {
      bodyId: id,
      target: new Vector3(),
      position: overview.clone().multiplyScalar(Math.min(sceneDistance(SYSTEM_AU) * OVERVIEW_DISTANCE * fit, maxDistance())),
      minDistance: sceneRadius(SUN.diameterKm) * 1.4,
      shift: clear.shift.clone().setY(clear.shift.y + clear.height * OVERVIEW_RAISE),
    }
  }

  const body = findBody(id)!
  const radius = bodyRadius(body)
  // Stand back far enough to have a planet's moons in the picture too. At true scale they are so
  // far out that the planet itself would be a dot.
  const widest = isTrueScale() ? 0 : Math.max(
    0,
    ...moonsOf(id).map((moon: Moon) => sceneMoonDistance(body as Planet, moon.distanceKm)),
  )
  const distance = eclipse ? radius * 5.5 : Math.max(radius * 7, widest * 2.9)
  const direction =
    id === 'sun' ? overview.clone() : eclipse ? eclipseDirection(eclipse) : daylightDirection(id)
  const fit = screenHeight / Math.min(clear.width, clear.height)

  return {
    bodyId: id,
    target: new Vector3(),
    position: direction.multiplyScalar(distance * fit),
    minDistance: closestTo(radius),
    shift: clear.shift,
  }
}

/** For a planet or moon: partly on the Sun's side, so that most of the picture is in daylight. */
function daylightDirection(id: BodyId): Vector3 {
  const body = findBody(id)
  const sunward = shownPosition(id).negate().normalize()
  const from = (angle: number) => sunward.clone().applyAxisAngle(UP, angle).setY(0.5).normalize()
  if (body && 'planetId' in body) {
    // Stand away from the moon's planet, which could otherwise be in front of it.
    const planet = shownPosition(body.planetId).sub(shownPosition(id))
    const choices = [0.7, -0.7, 1.1, -1.1].map(from)
    return choices.reduce((best, next) => (next.dot(planet) < best.dot(planet) ? next : best))
  }

  const direction = from(0.7)
  if (!body || !('ring' in body) || !body.ring) return direction

  // Some years this would look at the rings edge-on, as a thin line. Then climb above them.
  const pole = UP.clone().applyQuaternion(sharedAxisTilt(body.axis))
  const above = direction.dot(pole)
  if (above >= RING_OPENING) return direction
  return direction
    .addScaledVector(pole, -above)
    .setLength(Math.sqrt(1 - RING_OPENING ** 2))
    .addScaledVector(pole, RING_OPENING)
}

/** Where to stand for an eclipse: facing the shadow, but to the side, clear of the other body. */
function eclipseDirection(eclipse: Eclipse): Vector3 {
  const sunward = shownPosition(eclipse.kind === 'solar' ? 'earth' : 'moon').negate().normalize()
  if (eclipse.kind === 'lunar') return sunward.applyAxisAngle(UP, 0.65).setY(0.3).normalize()
  const side = new Vector3().crossVectors(UP, sunward)
  return placeToVector(eclipse.latitude, eclipse.longitude, eclipse.peak)
    .addScaledVector(side, 0.4)
    .addScaledVector(UP, 0.25)
    .normalize()
}

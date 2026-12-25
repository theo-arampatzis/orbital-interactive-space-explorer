import { MathUtils, Vector2, Vector3 } from 'three'
import { SUN, findBody, findPlace, moonsOf, type Moon, type PlaceId, type Planet } from '../data/bodies'
import { findCraft, type Spacecraft } from '../data/spacecraft'
import { sharedAxisTilt } from '../lib/axis'
import type { ClearArea } from '../lib/clearArea'
import { clock } from '../lib/clock'
import { placeToVector, type Eclipse } from '../lib/eclipses'
import { bodyRadius, craftHost, isTrueScale, sceneDistance, sceneMoonDistance, sceneRadius, shownPosition } from '../lib/scale'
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
  bodyId: PlaceId | null
  target: Vector3
  position: Vector3
  minDistance: number
  /** How far to slide the picture, in pixels, to centre it between the panels. */
  shift: Vector2
}

/** Works out where the camera should stand to look at a body, or at everything. */
export function viewOf(
  id: PlaceId | null,
  eclipse: Eclipse | null,
  screenHeight: number,
  clear: ClearArea,
  /** True to see all of a spacecraft's mission, and not only the spacecraft. */
  wholeMission = false,
  /** Where the camera comes from, seen from the body, to go around it as little as possible. */
  comingFrom?: Vector3,
): View {
  const craft = findCraft(id)
  // There is nothing to see of a craft before its launch or after its end, so look at where it is.
  const at = craft && craftHost(craft, clock.days)
  if (at && !wholeMission) return { ...viewOf(at, null, screenHeight, clear, false, comingFrom), bodyId: id }

  const tall = clear.width < clear.height
  const overview = tall ? TALL_OVERVIEW_DIRECTION : OVERVIEW_DIRECTION

  if (id === null || wholeMission) {
    // In a narrow space stand further back, so that Neptune's orbit still fits.
    const fit = (Math.max(1, (1.4 * clear.height) / clear.width) * screenHeight) / clear.height
    return {
      bodyId: null,
      target: new Vector3(),
      position: overview.clone().multiplyScalar(Math.min(sceneDistance(craft?.reachAu ?? SYSTEM_AU) * OVERVIEW_DISTANCE * fit, maxDistance())),
      minDistance: sceneRadius(SUN.diameterKm) * 1.4,
      shift: clear.shift.clone().setY(clear.shift.y + clear.height * OVERVIEW_RAISE),
    }
  }

  const body = findPlace(id)!
  const radius = bodyRadius(body)
  if (craft) return craftView(craft, radius, screenHeight / Math.min(clear.width, clear.height), clear)
  // Stand back far enough to have a planet's moons in the picture too. At true scale they are so
  // far out that the planet itself would be a dot.
  const widest = isTrueScale() ? 0 : Math.max(
    0,
    ...moonsOf(id).map((moon: Moon) => sceneMoonDistance(body as Planet, moon.distanceKm)),
  )
  const distance = eclipse ? radius * 5.5 : Math.max(radius * 7, widest * 2.9)
  const direction =
    id === 'sun'
      ? (comingFrom?.clone().normalize() ?? overview.clone())
      : eclipse
        ? eclipseDirection(eclipse)
        : daylightDirection(id, comingFrom)
  const fit = screenHeight / Math.min(clear.width, clear.height)

  return {
    bodyId: id,
    target: new Vector3(),
    position: direction.multiplyScalar(distance * fit),
    minDistance: closestTo(radius),
    shift: clear.shift,
  }
}

/** On the map a craft is seen from this far, or from farther if that shows a planet beside it. */
const CRAFT_DISTANCE = 1.5
const FARTHEST_WITH_PLANET = 20
const nearby = new Vector3()

/** Stands so that the planet a craft flies past is behind it, and so that the Sun shines on both. */
function craftView(craft: Spacecraft, radius: number, fit: number, clear: ClearArea): View {
  const place = shownPosition(craft.id)
  let distance = isTrueScale() ? radius * 7 : CRAFT_DISTANCE
  const direction = place.clone().negate().normalize()
  const target = new Vector3()
  let gap = Infinity
  for (const id of craft.visits) {
    const away = nearby.copy(place).sub(shownPosition(id))
    const reach = bodyRadius(findPlace(id)!)
    if (away.length() >= gap || away.length() > reach * 60) continue
    gap = away.length()
    const wanted = (gap + reach) * 1.8
    if (!isTrueScale() && wanted < FARTHEST_WITH_PLANET) {
      distance = Math.max(CRAFT_DISTANCE, wanted)
      // Between the two, so that both are in the picture.
      target.copy(away).multiplyScalar(-0.45)
    }
    // At true scale the planet can be far behind, so look almost straight at it.
    direction.copy(place).negate().normalize().addScaledVector(away.normalize(), isTrueScale() ? 5 : 1.1)
  }
  direction.setY(direction.y + 0.45)
  // A little to the side, or the craft would be exactly in front of the planet.
  direction.normalize().applyAxisAngle(UP, isTrueScale() ? 0.12 : 0.35)
  return {
    bodyId: craft.id,
    target,
    position: direction.multiplyScalar(distance * fit).add(target),
    minDistance: closestTo(radius),
    shift: clear.shift,
  }
}

/** How far from the Sun's direction to stand. More would show too much of the night side. */
const LEAST_ASIDE = 0.5
const MOST_ASIDE = 0.8

/** For a planet or moon: partly on the Sun's side, so that most of the picture is in daylight. */
function daylightDirection(id: PlaceId, comingFrom?: Vector3): Vector3 {
  const body = findBody(id)
  const sunward = shownPosition(id).negate().normalize()
  const from = (angle: number) => sunward.clone().applyAxisAngle(UP, angle).setY(0.5).normalize()
  if (body && 'planetId' in body) {
    // Stand away from the moon's planet, which could otherwise be in front of it.
    const planet = shownPosition(body.planetId).sub(shownPosition(id))
    const choices = [0.7, -0.7, 1.1, -1.1].map(from)
    return choices.reduce((best, next) => (next.dot(planet) < best.dot(planet) ? next : best))
  }

  let aside = 0.7
  if (comingFrom) {
    const angle = Math.atan2(comingFrom.x, comingFrom.z) - Math.atan2(sunward.x, sunward.z)
    // The short way round, to the left or to the right.
    const short = Math.atan2(Math.sin(angle), Math.cos(angle))
    aside = MathUtils.clamp(Math.abs(short), LEAST_ASIDE, MOST_ASIDE) * (short < 0 ? -1 : 1)
  }
  const direction = from(aside)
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

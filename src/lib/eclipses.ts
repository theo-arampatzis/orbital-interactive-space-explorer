import { MathUtils, Vector3 } from 'three'
import { MOONS, PLANETS, SUN } from '../data/bodies'
import { axisTilt, meridianAngle } from './axis'
import { steadyDays } from './clock'
import { moonVector } from './moon'
import { orbitPosition } from './orbit'

// Eclipses are worked out here in real kilometres, never from the picture. In the picture the
// Moon is far too close and everything but its direction is squeezed, so shadows measured
// there would be wrong.

const EARTH = PLANETS.find((planet) => planet.id === 'earth')!
const KM_PER_AU = 149_597_870.7
/** Sunlight is this old when it gets here, so shadows come from where the Sun was then. */
const SUNLIGHT_DAYS = 499 / 86_400
/** From one new moon to the next. */
const SYNODIC_MONTH_DAYS = 29.530589

export const SUN_RADIUS_KM = SUN.diameterKm / 2
export const EARTH_RADIUS_KM = EARTH.diameterKm / 2
export const MOON_RADIUS_KM = MOONS.find((moon) => moon.id === 'moon')!.diameterKm / 2
/** The air makes the Earth's shadow a little larger than the Earth's solid ball would. */
export const SHADOW_RADIUS_KM = EARTH_RADIUS_KM * 1.01

export interface Sky {
  /** From the middle of the Earth to the Sun and to the Moon, in real km. */
  sun: Vector3
  moon: Vector3
}

/** Pass a `result` to fill it again, in code that runs in every frame. */
export function skyAt(days: number, result: Sky = { sun: new Vector3(), moon: new Vector3() }): Sky {
  const steady = steadyDays(days)
  orbitPosition(EARTH.orbit, steady - SUNLIGHT_DAYS, result.sun).multiplyScalar(-KM_PER_AU)
  moonVector(steady, result.moon)
  return result
}

export type SolarType = 'total' | 'annular' | 'hybrid' | 'partial'
export type LunarType = 'total' | 'partial' | 'penumbral'

interface EclipseBase {
  /** The middle of the eclipse, and the first and last moment of any shadow. In days. */
  peak: number
  start: number
  end: number
  /** How deep it is, the way astronomers give it. */
  magnitude: number
}
export interface SolarEclipse extends EclipseBase {
  kind: 'solar'
  type: SolarType
  /** Where on the Earth it is deepest. North and east are positive. */
  latitude: number
  longitude: number
}
export interface LunarEclipse extends EclipseBase {
  kind: 'lunar'
  type: LunarType
}
export type Eclipse = SolarEclipse | LunarEclipse

/**
 * The shadow behind a ball lit by the Sun, some distance behind it. The dark core (umbra)
 * gets narrower with distance, and the half-shade around it (penumbra) gets wider. A core
 * below zero has come to a point already, and from there the Sun shows as a ring.
 */
export function shadowRadii(ballRadius: number, toSun: number, behind: number) {
  return {
    umbra: ballRadius - (behind * (SUN_RADIUS_KM - ballRadius)) / toSun,
    penumbra: ballRadius + (behind * (SUN_RADIUS_KM + ballRadius)) / toSun,
  }
}

/** The line through the middle of the Moon's shadow, and how near it passes to the Earth's middle. */
function moonShadow({ sun, moon }: Sky) {
  const direction = moon.clone().sub(sun).normalize()
  const behind = -moon.dot(direction)
  const nearest = moon.clone().addScaledVector(direction, behind)
  return { direction, behind, nearest, miss: nearest.length(), toSun: moon.distanceTo(sun) }
}

/** Where the middle of the Moon's shadow lands, from the Earth's middle, or null if it misses. */
export function shadowSpot(sky: Sky): Vector3 | null {
  const { direction, nearest, miss } = moonShadow(sky)
  if (miss >= EARTH_RADIUS_KM) return null
  return nearest.addScaledVector(direction, -Math.sqrt(EARTH_RADIUS_KM ** 2 - miss ** 2))
}

/** How far the Moon is from the line through the middle of the Earth's shadow. */
export function earthShadow({ sun, moon }: Sky) {
  const direction = sun.clone().negate().normalize()
  const behind = moon.dot(direction)
  const offset = moon.clone().addScaledVector(direction, -behind)
  return {
    direction,
    offset,
    miss: offset.length(),
    ...shadowRadii(SHADOW_RADIUS_KM, sun.length(), behind),
  }
}

/** Places on the Earth, turning with it. The two functions undo each other. */
export function placeToVector(latitude: number, longitude: number, days: number): Vector3 {
  const lat = MathUtils.degToRad(latitude)
  const angle = MathUtils.degToRad(longitude) + meridianAngle(EARTH.axis, steadyDays(days))
  return new Vector3(
    Math.cos(lat) * Math.cos(angle),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(angle),
  ).applyQuaternion(axisTilt(EARTH.axis))
}

function vectorToPlace(vector: Vector3, days: number) {
  const local = vector.clone().normalize().applyQuaternion(axisTilt(EARTH.axis).invert())
  const angle = Math.atan2(-local.z, local.x) - meridianAngle(EARTH.axis, steadyDays(days))
  return {
    latitude: MathUtils.radToDeg(Math.asin(local.y)),
    longitude: MathUtils.euclideanModulo(MathUtils.radToDeg(angle) + 180, 360) - 180,
  }
}

/** Finds the moment near a guess when `miss` is smallest, by closing in from both sides. */
function smallest(miss: (days: number) => number, guess: number): number {
  let from = guess - 0.4
  let to = guess + 0.4
  while (to - from > 1e-5) {
    const third = (to - from) / 3
    if (miss(from + third) < miss(to - third)) to -= third
    else from += third
  }
  return (from + to) / 2
}

/** The first or last moment that `inShadow` is true, in steps of a minute. */
function edge(inShadow: (days: number) => boolean, peak: number, direction: 1 | -1): number {
  const minute = direction / 1440
  let days = peak
  while (inShadow(days + minute)) days += minute
  return days
}

function solarEclipse(peak: number): SolarEclipse | null {
  const touches = (days: number) => {
    const { miss, toSun, behind } = moonShadow(skyAt(days))
    return miss < EARTH_RADIUS_KM + shadowRadii(MOON_RADIUS_KM, toSun, behind).penumbra
  }
  if (!touches(peak)) return null

  const { sun, moon } = skyAt(peak)
  const { behind, nearest, miss, toSun } = moonShadow({ sun, moon })
  // The day side of the Earth bulges towards the Moon, where the shadow is a little wider.
  const bulge = Math.sqrt(Math.max(0, EARTH_RADIUS_KM ** 2 - miss ** 2))
  const place = shadowSpot({ sun, moon }) ?? nearest.clone().setLength(EARTH_RADIUS_KM)
  const atGround = shadowRadii(MOON_RADIUS_KM, toSun, behind - bulge).umbra
  const atEdge = shadowRadii(MOON_RADIUS_KM, toSun, behind).umbra

  const view = viewFrom(place, { sun, moon })
  const central = miss < EARTH_RADIUS_KM + Math.abs(atEdge)
  const type = !central
    ? 'partial'
    : atGround < 0
      ? 'annular'
      : // Total in the middle of the path, but a ring at the ends, where the ground is farther.
        atEdge < 0
        ? 'hybrid'
        : 'total'

  return {
    kind: 'solar',
    type,
    peak,
    start: edge(touches, peak, -1),
    end: edge(touches, peak, 1),
    magnitude: central
      ? view.moonSize / view.sunSize
      : (view.sunSize + view.moonSize - view.apart) / (2 * view.sunSize),
    ...vectorToPlace(place, peak),
  }
}

function lunarEclipse(peak: number): LunarEclipse | null {
  const touches = (days: number) => {
    const { miss, penumbra } = earthShadow(skyAt(days))
    return miss < penumbra + MOON_RADIUS_KM
  }
  if (!touches(peak)) return null
  const { miss, umbra } = earthShadow(skyAt(peak))
  const magnitude = (umbra + MOON_RADIUS_KM - miss) / (2 * MOON_RADIUS_KM)
  return {
    kind: 'lunar',
    type: magnitude >= 1 ? 'total' : magnitude > 0 ? 'partial' : 'penumbral',
    peak,
    start: edge(touches, peak, -1),
    end: edge(touches, peak, 1),
    magnitude,
  }
}

/** What someone sees from a place given in km from the Earth's middle. Sizes are angles. */
export function viewFrom(place: Vector3, { sun, moon }: Sky) {
  const toSun = sun.clone().sub(place)
  const toMoon = moon.clone().sub(place)
  return {
    toSun,
    toMoon,
    sunSize: Math.asin(SUN_RADIUS_KM / toSun.length()),
    moonSize: Math.asin(MOON_RADIUS_KM / toMoon.length()),
    apart: toSun.angleTo(toMoon),
  }
}

/** The part of one disc that a second disc covers, from 0 to 1. */
export function coveredPart(size: number, otherSize: number, apart: number): number {
  if (apart >= size + otherSize) return 0
  if (apart <= Math.abs(size - otherSize)) return Math.min(1, (otherSize / size) ** 2)
  // Two circle segments make up the lens where the discs overlap.
  const a = Math.acos((apart ** 2 + size ** 2 - otherSize ** 2) / (2 * apart * size))
  const b = Math.acos((apart ** 2 + otherSize ** 2 - size ** 2) / (2 * apart * otherSize))
  const lens =
    size ** 2 * (a - Math.sin(2 * a) / 2) + otherSize ** 2 * (b - Math.sin(2 * b) / 2)
  return lens / (Math.PI * size ** 2)
}

/**
 * The next eclipses after a date. Every new moon could bring a solar eclipse and every full
 * moon a lunar one, so it goes from one to the next and keeps those where a shadow lands.
 */
export function nextEclipses(after: number, count: number): Eclipse[] {
  const found: Eclipse[] = []
  // A new moon on 6 January 2000, about 5.26 days after noon on 1 January.
  let half = Math.floor(((after - 5.26) / SYNODIC_MONTH_DAYS) * 2) - 1
  while (found.length < count) {
    const guess = 5.26 + (half * SYNODIC_MONTH_DAYS) / 2
    const solar = half % 2 === 0
    const exact = closestSyzygy(guess, solar)
    const eclipse = solar
      ? solarEclipse(smallest((days) => moonShadow(skyAt(days)).miss, exact))
      : lunarEclipse(smallest((days) => earthShadow(skyAt(days)).miss, exact))
    if (eclipse && eclipse.end > after) found.push(eclipse)
    half++
  }
  return found
}

/** The real new or full moon can be 14 hours from the average one, so step closer first. */
function closestSyzygy(guess: number, solar: boolean): number {
  let days = guess
  for (let i = 0; i < 4; i++) {
    const { sun, moon } = skyAt(days)
    const along = (v: Vector3) => Math.atan2(-v.z, v.x)
    const ahead = along(moon) - along(sun) - (solar ? 0 : Math.PI)
    const wrapped = MathUtils.euclideanModulo(ahead + Math.PI, 2 * Math.PI) - Math.PI
    days -= (wrapped / (2 * Math.PI)) * SYNODIC_MONTH_DAYS
  }
  return days
}

import { MathUtils, Vector3 } from 'three'
import {
  PLANETS,
  findBody,
  findPlace,
  moonsOf,
  type Moon,
  type Place,
  type PlaceId,
  type Planet,
  type Swing,
} from '../data/bodies'
import { findSmallWorld } from '../data/smallWorlds'
import { findCraft, type Spacecraft } from '../data/spacecraft'
import { meridianAngle, sharedAxisTilt, skyDirection, turnDays } from './axis'
import { LimitedTime, clock, steadyDays } from './clock'
import { moonOrbitPole, moonVector } from './moon'
import { KM_PER_AU, orbitPosition } from './orbit'
import { smallWorldPosition } from './ovals'
import { phaseOf, trackPlace } from './tracks'

// At true scale the planets would be invisible specks: the Earth is about
// 11,700 of its own diameters away from the Sun. So sizes and distances each get
// their own scale. Raising a number to a power below 1 shrinks large values
// far more than small ones, and never changes their order.
//
// The other choice is true scale, where one unit is one km and nothing is changed at all.

let trueScale = false
/** Everything below follows this. The store sets it, and has the 3D scene built again. */
export function setTrueScale(on: boolean) {
  trueScale = on
}
export const isTrueScale = () => trueScale

const EARTH_DIAMETER_KM = 12_756

/** Real diameter in km to sphere radius in scene units. The Earth is 0.6. */
export function sceneRadius(diameterKm: number): number {
  if (trueScale) return diameterKm / 2
  return 0.6 * (diameterKm / EARTH_DIAMETER_KM) ** 0.45
}

/** Real distance in au to distance from the Sun in scene units. The Earth is 16.5. */
export function sceneDistance(distanceAu: number): number {
  if (trueScale) return distanceAu * KM_PER_AU
  return EARTH_DISTANCE * distanceAu ** DISTANCE_POWER
}
/** Also used by the program that places the asteroid belt. See scene/Belt.tsx. */
export const EARTH_DISTANCE = 16.5
export const DISTANCE_POWER = 0.42

/** Moves a real place in au to its place in the scene. The direction stays exact. */
export function compress(position: Vector3): Vector3 {
  return position.setLength(sceneDistance(position.length()))
}

/** Where a planet is in the scene, a number of days after noon on 1 January 2000. */
export function planetPosition(planet: Planet, days: number, result = new Vector3()): Vector3 {
  return compress(orbitPosition(planet.orbit, days, result))
}

/**
 * Real distance from a planet to a scene distance. It starts from the planet's surface, or
 * the outer edge of its rings, so that no moon ends up inside. The scale is a strong one:
 * at anything near true scale, our Moon's orbit would reach past Venus on this map.
 */
export function sceneMoonDistance(planet: Planet, distanceKm: number): number {
  if (trueScale) return distanceKm
  const edgeKm = edgeOf(planet)
  return edgeKm * planetScale(planet) * (distanceKm / edgeKm) ** MOON_POWER
}
const MOON_POWER = 0.18

/** How far a body reaches from its middle, in km, with its rings. */
const edgeOf = (body: Place) =>
  ('ring' in body && body.ring?.outerRadiusKm) || ('diameterKm' in body ? body.diameterKm / 2 : 0)

/** Scene units per km on a planet. Its rings and moons have the same scale as the planet. */
export function planetScale(planet: Planet): number {
  return sceneRadius(planet.diameterKm) / (planet.diameterKm / 2)
}

/** On the map an asteroid is never smaller than this, or the camera could not get close enough. */
const SMALLEST_WORLD = 0.09
/** On the map every spacecraft is this large. */
const CRAFT_RADIUS = 0.1

/** The radius of anything in the scene. Moons are in true proportion to their own planet. */
export function bodyRadius(body: Place): number {
  if ('sizeM' in body) return trueScale ? body.sizeM / 2000 : CRAFT_RADIUS
  if ('planetId' in body) return (body.diameterKm / 2) * planetScale(planetOf(body))
  const radius = sceneRadius(body.diameterKm)
  return trueScale || findBody(body.id) ? radius : Math.max(radius, SMALLEST_WORLD)
}

const planetOfMoon = new Map(
  PLANETS.flatMap((planet) => moonsOf(planet.id).map((moon) => [moon.id, planet] as const)),
)
export const planetOf = (moon: Moon): Planet => planetOfMoon.get(moon.id)!

/** From a planet to its moon in the scene. */
export function moonOffset(moon: Moon, days: number, result = new Vector3()): Vector3 {
  const steady = steadyDays(days)
  if (moon.axis) {
    // The moon's longitude 0 faces the planet, so the moon is the opposite way from there.
    const angle = meridianAngle(moon.axis, steady) + Math.PI
    result.set(Math.cos(angle), 0, -Math.sin(angle)).applyQuaternion(sharedAxisTilt(moon.axis))
    result.multiplyScalar(moon.distanceKm)
    if (moon.swing) swingRound(moon.swing, steady, result)
  } else {
    moonVector(steady, result)
  }
  return result.setLength(sceneMoonDistance(planetOf(moon), result.length()))
}

/** The direction square to a moon's orbit. */
export function moonOrbitUp(moon: Moon, days: number, result = new Vector3()): Vector3 {
  if (!moon.axis) return moonOrbitPole(steadyDays(days), result)
  skyDirection(moon.axis.poleRaDeg, moon.axis.poleDecDeg, result)
  return moon.swing ? swingRound(moon.swing, steadyDays(days), result) : result
}

const swingAxis = new Vector3()

/** Turns a direction as far as a moon's whole orbit has swung round since the day its figures are for. */
function swingRound({ aroundRaDeg, aroundDecDeg, degPerCentury, fromDay }: Swing, days: number, result: Vector3) {
  skyDirection(aroundRaDeg, aroundDecDeg, swingAxis)
  return result.applyAxisAngle(swingAxis, MathUtils.degToRad((degPerCentury * (days - fromDay)) / 36_525))
}

/**
 * The time each moon runs on. Io goes around in under two days, so at 10 days per
 * second it would only flicker. The limit lets the fastest moon of a planet go around once in
 * 2.5 seconds, and slows its other moons by just as much, so they keep their rhythm.
 */
const moonTimes = new Map(
  PLANETS.flatMap((planet) => {
    const moons = moonsOf(planet.id)
    const limit = Math.min(...moons.map((moon) => moon.orbitalPeriodDays)) * 0.4
    return moons.map((moon) => {
      const time = new LimitedTime(limit, moon.axis ? turnDays(moon.axis) : moon.orbitalPeriodDays)
      return [moon.id, time] as const
    })
  }),
)
export const moonDays = (moon: Moon) => moonTimes.get(moon.id)!.days

/** Where anything but a spacecraft or a moon really is, in au from the Sun. */
function realPosition(id: PlaceId, days: number, result: Vector3): Vector3 {
  const world = findSmallWorld(id)
  if (world) return smallWorldPosition(world, days, result)
  const body = findBody(id)
  return body && 'orbit' in body ? orbitPosition((body as Planet).orbit, days, result) : result.set(0, 0, 0)
}

/** Just above a planet, a craft is drawn this many radii from its middle. Farther out, it goes up slowly. */
const CRAFT_GAP = 1.2
const CRAFT_POWER = 0.07

/** The place of a spacecraft by the scale of the map alone. Good from afar, where the bends would only distract. */
export function craftPlainPosition(craft: Spacecraft, days: number, result = new Vector3()): Vector3 {
  const { around, km } = trackPlace(craft, days)
  realPosition(around, days, host)
  return compress(result.copy(km).divideScalar(KM_PER_AU).add(host))
}

/**
 * Where a spacecraft is drawn from afar: on the plain curve, which is also its line there. The line may lead
 * through the enlarged planet. There the craft goes along the outside of the planet, so that it stays in sight.
 */
export function craftFarPosition(craft: Spacecraft, days: number, result = new Vector3()): Vector3 {
  craftPlainPosition(craft, days, result)
  for (const id of craft.visits) {
    compress(realPosition(id, days, host))
    const clear = bodyRadius(findPlace(id)!) + CRAFT_RADIUS
    if (result.distanceTo(host) < clear) return result.sub(host).setLength(clear).add(host)
  }
  return result
}

let closeUpId: PlaceId | null = null
/** The spacecraft that the camera is with, if any. The store sets it. */
export function setCloseUp(id: PlaceId | null) {
  closeUpId = id
}

/** Where a spacecraft is drawn now. This has to fit the line that scene/Spacecraft.tsx draws for it. */
export function craftShownPosition(craft: Spacecraft, days: number, result = new Vector3()): Vector3 {
  return trueScale || craft.id === closeUpId ? craftPosition(craft, days, result) : craftFarPosition(craft, days, result)
}

const real = new Vector3()
const host = new Vector3()
const offset = new Vector3()

/**
 * Where a spacecraft is drawn close up. At true scale that is simply where it is. The map draws planets
 * hundreds of times too large, so a craft that flies past one would vanish inside it. Near the
 * bodies it visits, it is therefore moved outwards, by a scale like that of the moons but a stronger
 * one, so that its path bends as little as possible. Its direction from the planet stays the real one.
 */
export function craftPosition(craft: Spacecraft, days: number, result = new Vector3()): Vector3 {
  const { around, km } = trackPlace(craft, days)
  realPosition(around, days, host)
  if (trueScale) return result.copy(host).multiplyScalar(KM_PER_AU).add(km)

  real.copy(km).divideScalar(KM_PER_AU).add(host)
  compress(result.copy(real))
  for (const id of craft.visits) {
    realPosition(id, days, host)
    const body = findPlace(id)!
    const edgeKm = edgeOf(body)
    const edge = edgeKm * (bodyRadius(body) / ('diameterKm' in body ? body.diameterKm / 2 : 1))
    // Kilometres are more exact when they are measured from the body itself.
    if (id === around) offset.copy(km)
    else offset.copy(real).sub(host).multiplyScalar(KM_PER_AU)
    const distanceKm = offset.length()
    // From here on out the map itself keeps the two far enough apart, even towards the Sun,
    // where it squeezes the space around a planet the most.
    const perKm = (DISTANCE_POWER * sceneDistance(host.length())) / (host.length() * KM_PER_AU)
    const clearKm = ((edge * CRAFT_GAP) / (perKm * edgeKm ** CRAFT_POWER)) ** (1 / (1 - CRAFT_POWER))
    if (distanceKm > clearKm) continue
    const near = 1 - MathUtils.smoothstep(distanceKm, clearKm / 2, clearKm)
    const drawn = Math.max(edge * CRAFT_GAP * (distanceKm / edgeKm) ** CRAFT_POWER, edge + CRAFT_RADIUS * 1.6)
    return result.lerp(offset.setLength(drawn).add(compress(host)), near)
  }
  return result
}

/** How far a craft really is from the Sun and the Earth. Also fills in its real place in km. */
export function craftDistances(craft: Spacecraft, days: number, result: Vector3) {
  const { around, km } = trackPlace(craft, days)
  realPosition(around, days, result).multiplyScalar(KM_PER_AU).add(km)
  const earth = realPosition('earth', days, host).multiplyScalar(KM_PER_AU)
  return { sunKm: result.length(), earthKm: result.distanceTo(earth) }
}

/** Where a spacecraft is before its launch and after its end: at this body. Otherwise null. */
export function craftHost(craft: Spacecraft, days: number): PlaceId | null {
  const phase = phaseOf(craft, days)
  if (phase === 'flying') return null
  return phase === 'waiting' ? 'earth' : (craft.endsAt ?? null)
}

/** Where anything is drawn now. The Sun, and the whole system, stay at the centre. */
export function shownPosition(id: PlaceId | null, result = new Vector3()): Vector3 {
  const craft = findCraft(id)
  if (craft) {
    const at = craftHost(craft, clock.days)
    return at ? shownPosition(at, result) : craftShownPosition(craft, clock.days, result)
  }
  const world = findSmallWorld(id)
  if (world) return compress(smallWorldPosition(world, clock.days, result))
  const body = findBody(id)
  if (!body || body.id === 'sun') return result.set(0, 0, 0)
  if (!('planetId' in body)) return planetPosition(body as Planet, clock.days, result)
  moonOffset(body, moonDays(body), fromPlanet)
  return planetPosition(planetOf(body), clock.days, result).add(fromPlanet)
}
const fromPlanet = new Vector3()

import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import type { Axis } from '../data/bodies'
import { toScene } from './orbit'

/** The angle between the Earth's equator and its orbit, on 1 January 2000. */
const SKY_TILT = MathUtils.degToRad(23.4392911)

/** A sky position, given the way star maps do, to a direction in the scene. */
export function skyDirection(raDeg: number, decDeg: number, result = new Vector3()): Vector3 {
  const ra = MathUtils.degToRad(raDeg)
  const dec = MathUtils.degToRad(decDeg)
  const x = Math.cos(dec) * Math.cos(ra)
  const y = Math.cos(dec) * Math.sin(ra)
  const z = Math.sin(dec)
  // Star maps are measured from the Earth's equator, the scene from the Earth's orbit.
  return toScene(
    x,
    y * Math.cos(SKY_TILT) + z * Math.sin(SKY_TILT),
    z * Math.cos(SKY_TILT) - y * Math.sin(SKY_TILT),
    result,
  )
}

/**
 * The turn that points a body's axis the right way. After it, y is the north pole and x is
 * the point on the equator that the meridian angle is measured from.
 */
export function axisTilt({ poleRaDeg, poleDecDeg }: Axis): Quaternion {
  const y = skyDirection(poleRaDeg, poleDecDeg)
  const x = skyDirection(poleRaDeg + 90, 0)
  const z = new Vector3().crossVectors(x, y)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
}

const knownTilts = new WeakMap<Axis, Quaternion>()

/** The same turn, worked out once for each axis, since it never changes. Do not alter it. */
export function sharedAxisTilt(axis: Axis): Readonly<Quaternion> {
  let tilt = knownTilts.get(axis)
  if (!tilt) knownTilts.set(axis, (tilt = axisTilt(axis)))
  return tilt
}

/** How long one full turn takes. */
export const turnDays = ({ meridianDegPerDay }: Axis) => 360 / Math.abs(meridianDegPerDay)

/** How far a body has turned around its axis, in radians. */
export function meridianAngle({ meridianDeg, meridianDegPerDay }: Axis, days: number): number {
  return MathUtils.degToRad((meridianDeg + meridianDegPerDay * days) % 360)
}

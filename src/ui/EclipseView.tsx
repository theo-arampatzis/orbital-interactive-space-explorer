import { Vector3 } from 'three'
import {
  EARTH_RADIUS_KM,
  MOON_RADIUS_KM,
  coveredPart,
  earthShadow,
  placeToVector,
  skyAt,
  viewFrom,
  type LunarEclipse,
  type SolarEclipse,
} from '../lib/eclipses'

const NORTH = new Vector3(0, 1, 0)

/** Where something is on a flat picture of the sky, looking along `forward`, north up. */
function onPicture(offset: Vector3, forward: Vector3): [x: number, y: number] {
  const right = new Vector3().crossVectors(forward, NORTH).normalize()
  const up = new Vector3().crossVectors(right, forward)
  return [offset.dot(right), -offset.dot(up)]
}

/** The Sun and Moon as someone at the deepest place sees them. */
export function solarView(eclipse: SolarEclipse, days: number) {
  const place = placeToVector(eclipse.latitude, eclipse.longitude, days)
  const view = viewFrom(place.clone().multiplyScalar(EARTH_RADIUS_KM), skyAt(days))
  const forward = view.toSun.clone().normalize()
  const offset = view.toMoon.clone().normalize().sub(forward)
  const [x, y] = onPicture(offset, forward)
  return {
    x: x / view.sunSize,
    y: y / view.sunSize,
    moonSize: view.moonSize / view.sunSize,
    covered: coveredPart(view.sunSize, view.moonSize, view.apart),
    sunIsUp: forward.dot(place) > -0.015,
  }
}

const SUN = 30

export function SolarPicture({ eclipse, days }: { eclipse: SolarEclipse; days: number }) {
  const { x, y, moonSize, covered, sunIsUp } = solarView(eclipse, days)
  return (
    <svg className="eclipse-view" viewBox="-90 -48 180 96" role="img" aria-label="The Sun and Moon in the sky">
      <defs>
        <radialGradient id="corona">
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {sunIsUp ? (
        <>
          {/* The Sun's faint outer air shows only when the bright disc is fully hidden. */}
          {covered >= 1 && <circle r={SUN * 1.55} fill="url(#corona)" />}
          <circle r={SUN} fill="#ffc46b" />
          <circle className="new-moon" cx={x * SUN} cy={y * SUN} r={moonSize * SUN} />
        </>
      ) : (
        <text textAnchor="middle" y="3">
          The Sun is below the horizon
        </text>
      )}
    </svg>
  )
}

/** The Moon and the Earth's shadow, seen from the Earth. */
export function lunarView(days: number) {
  const { direction, offset, miss, umbra, penumbra } = earthShadow(skyAt(days))
  const [x, y] = onPicture(offset, direction)
  return { x, y, umbra, penumbra, covered: coveredPart(MOON_RADIUS_KM, umbra, miss) }
}

const PER_KM = 46 / 9_500

export function LunarPicture({ days }: { eclipse: LunarEclipse; days: number }) {
  const { x, y, umbra, penumbra } = lunarView(days)
  const moon = { cx: x * PER_KM, cy: y * PER_KM, r: MOON_RADIUS_KM * PER_KM }
  return (
    <svg className="eclipse-view" viewBox="-90 -48 180 96" role="img" aria-label="The Moon and the shadow of the Earth">
      <clipPath id="moon-disc">
        <circle {...moon} />
      </clipPath>
      <circle className="shadow-edge" r={penumbra * PER_KM} />
      <circle className="shadow-edge" r={umbra * PER_KM} />
      <circle {...moon} fill="#d6d1c7" />
      <g clipPath="url(#moon-disc)">
        <circle r={penumbra * PER_KM} fill="#05070a" opacity="0.3" />
        <circle r={umbra * PER_KM} fill="#7d2f18" opacity="0.94" />
      </g>
    </svg>
  )
}

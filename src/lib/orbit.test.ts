import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { PLANETS, SUN } from '../data/bodies'
import { axisTilt, meridianAngle } from './axis'
import { daysFromMs } from './clock'
import { orbitOutline, orbitPosition, solveKepler } from './orbit'

const planet = (id: string) => PLANETS.find((p) => p.id === id)!
const days = (date: string) => daysFromMs(Date.parse(date))

describe('oval orbits', () => {
  it('solves Kepler’s equation', () => {
    for (const mean of [0, 0.5, 2, 3.1, 5]) {
      const angle = solveKepler(mean, 0.2056)
      expect(angle - 0.2056 * Math.sin(angle)).toBeCloseTo(mean, 9)
    }
  })

  it('brings the Earth closest to the Sun in early January and farthest in early July', () => {
    const distance = (date: string) => orbitPosition(planet('earth').orbit, days(date)).length()
    expect(distance('2026-01-03T17:00Z')).toBeCloseTo(0.9833, 3)
    expect(distance('2026-07-06T17:00Z')).toBeCloseTo(1.0166, 3)
  })

  // Dates that anyone can look up. Each needs two planets in the right place.
  it('puts the planets in line on the days they were', () => {
    const angle = (a: string, b: string, date: string) =>
      MathUtils.radToDeg(
        orbitPosition(planet(a).orbit, days(date)).angleTo(
          orbitPosition(planet(b).orbit, days(date)),
        ),
      )
    // Venus crossed the face of the Sun.
    expect(angle('venus', 'earth', '2012-06-06T01:30Z')).toBeLessThan(0.15)
    // Mercury crossed the face of the Sun.
    expect(angle('mercury', 'earth', '2019-11-11T15:20Z')).toBeLessThan(0.1)
    // Mars was opposite the Sun. The two orbits are not in one plane, so not exactly 0.
    expect(angle('mars', 'earth', '2025-01-16T02:30Z')).toBeLessThan(2)
  })

  it('draws every planet on its own line', () => {
    for (const { orbit, name } of PLANETS) {
      const place = orbitPosition(orbit, 9000)
      const gap = Math.min(...orbitOutline(orbit, 9000, 2000).map((p) => p.distanceTo(place)))
      expect(gap / place.length(), name).toBeLessThan(0.002)
    }
  })
})

describe('axes', () => {
  it('tilts every planet by the amount NASA gives', () => {
    for (const { axis, orbit, axialTiltDeg, rotationPeriodHours, name } of PLANETS) {
      const pole = new Vector3(0, 1, 0).applyQuaternion(axisTilt(axis))
      const [a, b] = [orbitPosition(orbit, 0), orbitPosition(orbit, 20)]
      const tilt = MathUtils.radToDeg(pole.angleTo(a.cross(b)))
      // NASA names the pole of a backwards planet the other way round.
      expect(rotationPeriodHours < 0 ? 180 - tilt : tilt, name).toBeCloseTo(axialTiltDeg, 0)
    }
  })

  it('turns every body in the time NASA gives', () => {
    for (const { axis, rotationPeriodHours, name } of [SUN, ...PLANETS]) {
      const hours = (360 / axis.meridianDegPerDay) * 24
      expect(hours / rotationPeriodHours, name).toBeCloseTo(1, 1)
    }
  })

  it('leans the north pole towards the Sun in June, with Greenwich at noon', () => {
    const { orbit, axis } = planet('earth')
    const time = days('2026-06-21T12:00Z')
    const toSun = orbitPosition(orbit, time).negate().normalize()
    const local = toSun
      .applyQuaternion(axisTilt(axis).invert())
      .applyAxisAngle(new Vector3(0, 1, 0), -meridianAngle(axis, time))
    expect(MathUtils.radToDeg(Math.asin(local.y))).toBeCloseTo(23.4, 1)
    expect(Math.abs(MathUtils.radToDeg(Math.atan2(-local.z, local.x)))).toBeLessThan(1)
  })
})

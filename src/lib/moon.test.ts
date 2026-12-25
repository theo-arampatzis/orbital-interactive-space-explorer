import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { MOONS, PLANETS } from '../data/bodies'
import { skyDirection } from './axis'
import { daysFromMs, steadyDays } from './clock'
import { moonOrbitPole, moonVector } from './moon'
import {
  bodyRadius,
  moonOffset,
  moonOrbitUp,
  planetOf,
  planetPosition,
  sceneMoonDistance,
  sceneRadius,
} from './scale'

const moon = (id: string) => MOONS.find((m) => m.id === id)!

describe('our Moon', () => {
  // An example worked out in Meeus's book, for 12 April 1992.
  it('agrees with the worked example it was built from', () => {
    const vector = moonVector(2_448_724.5 - 2_451_545)
    const turned = 1.396971 * ((2_448_724.5 - 2_451_545) / 36_525)
    const longitude = MathUtils.radToDeg(Math.atan2(-vector.z, vector.x)) + turned
    const latitude = MathUtils.radToDeg(Math.asin(vector.y / vector.length()))
    expect(longitude).toBeCloseTo(133.162655, 1)
    expect(Math.abs(longitude - 133.162655)).toBeLessThan(0.02)
    expect(Math.abs(latitude - -3.229126)).toBeLessThan(0.02)
    expect(Math.abs(vector.length() - 368_409.7)).toBeLessThan(60)
  })

  it('stays close to the drawn orbit', () => {
    for (let days = 9000; days < 16_000; days += 3.7) {
      const off = 90 - MathUtils.radToDeg(moonVector(days).angleTo(moonOrbitPole(days)))
      expect(Math.abs(off)).toBeLessThan(0.4)
    }
  })
})

describe('the other moons', () => {
  it('go around in the time NASA gives', () => {
    for (const { axis, orbitalPeriodDays, name } of MOONS) {
      if (axis) {
        expect(Math.abs(360 / axis.meridianDegPerDay) / orbitalPeriodDays, name).toBeCloseTo(1, 2)
      }
    }
  })

  it('circle over the equator of their planet, except Triton', () => {
    for (const m of MOONS) {
      if (!m.axis) continue
      const { poleRaDeg, poleDecDeg } = planetOf(m).axis
      const lean = moonOrbitUp(m, 0).angleTo(skyDirection(poleRaDeg, poleDecDeg))
      // JPL gives 157.3 degrees for Triton. Going backwards, that is 22.7 the other way up.
      expect(Math.abs(MathUtils.radToDeg(lean) - (m.id === 'triton' ? 22.7 : 0)), m.name).toBeLessThan(0.8)
    }
  })

  // A famous rule: these three can never all be on the same side of Jupiter.
  it('keep the rhythm of Io, Europa and Ganymede', () => {
    const angle = (id: string, days: number) => {
      const { meridianDeg, meridianDegPerDay } = moon(id).axis!
      return meridianDeg + meridianDegPerDay * days
    }
    for (const days of [0, 5000, 10_000]) {
      const sum = angle('io', days) - 3 * angle('europa', days) + 2 * angle('ganymede', days)
      expect(Math.cos(MathUtils.degToRad(sum))).toBeLessThan(-0.99)
    }
  })
})

describe('the scene', () => {
  it('keeps every moon outside its planet and clear of the planets next door', () => {
    for (const m of MOONS) {
      const planet = planetOf(m)
      const distance = sceneMoonDistance(planet, m.distanceKm)
      const edge = (planet.ring?.outerRadiusKm ?? 0) * (sceneRadius(planet.diameterKm) / (planet.diameterKm / 2))
      expect(distance - bodyRadius(m), m.name).toBeGreaterThan(
        Math.max(edge, sceneRadius(planet.diameterKm)),
      )
      const reach = distance * 1.02 + bodyRadius(m)
      const start = daysFromMs(Date.UTC(2020, 0, 1))
      for (const other of PLANETS) {
        if (other === planet) continue
        let nearest = Infinity
        for (let day = 0; day < 9000; day += 2) {
          const gap = planetPosition(planet, start + day).distanceTo(planetPosition(other, start + day))
          nearest = Math.min(nearest, gap)
        }
        expect(nearest - sceneRadius(other.diameterKm), `${m.name} and ${other.name}`).toBeGreaterThan(reach)
      }
    }
  })

  it('puts the Moon where the formula says', () => {
    const days = 9500
    const real = moonVector(steadyDays(days), new Vector3())
    expect(moonOffset(moon('moon'), days).angleTo(real)).toBeCloseTo(0, 6)
  })
})

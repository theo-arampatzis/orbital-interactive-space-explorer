import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { MOONS, PLANETS } from '../data/bodies'
import { skyDirection } from './axis'
import { toScene } from './orbit'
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

  // Asked from JPL Horizons, for noon on a day in 1969, 1990, 2026 and 2048: the direction from the planet.
  it('are where JPL says', () => {
    const places: [id: string, days: number, x: number, y: number, z: number][] = [
      ['io', -11122, -0.7001, 0.7138, 0.0150],
      ['io', -3528, 0.6343, -0.7728, -0.0189],
      ['io', 9856, 0.6945, 0.7186, 0.0360],
      ['io', 17582, 0.1447, 0.9888, 0.0376],
      ['europa', -11122, -0.4362, -0.8993, -0.0310],
      ['europa', -3528, 0.7199, 0.6927, 0.0426],
      ['europa', 9856, 0.9995, 0.0243, 0.0206],
      ['europa', 17582, -0.7205, -0.6921, -0.0433],
      ['ganymede', -11122, 0.8857, 0.4636, 0.0256],
      ['ganymede', -3528, -0.9999, 0.0099, -0.0101],
      ['ganymede', 9856, 0.3310, 0.9427, 0.0409],
      ['ganymede', 17582, 0.9116, 0.4099, 0.0301],
      ['callisto', -11122, 0.2610, -0.9649, -0.0300],
      ['callisto', -3528, 0.4353, -0.9000, -0.0242],
      ['callisto', 9856, 0.2227, -0.9745, -0.0275],
      ['callisto', 17582, -0.1544, -0.9875, -0.0322],
      ['titan', -11122, 0.7295, -0.6338, 0.2572],
      ['titan', -3528, 0.6404, 0.6551, -0.4010],
      ['titan', 9856, -0.9943, 0.0939, 0.0505],
      ['titan', 17582, 0.9883, 0.0700, -0.1354],
      ['titania', -11122, -0.0394, 0.1486, 0.9881],
      ['titania', -3528, 0.9615, -0.2318, -0.1476],
      ['titania', 9856, -0.7259, 0.0634, -0.6849],
      ['titania', 17582, 0.4723, 0.0200, 0.8812],
      ['triton', -11122, 0.6610, -0.3415, -0.6682],
      ['triton', -3528, -0.3658, -0.7749, -0.5155],
      ['triton', 9856, -0.1257, 0.6826, 0.7199],
      ['triton', 17582, -0.5697, -0.8104, -0.1371],
    ]
    for (const [id, days, x, y, z] of places) {
      const off = MathUtils.radToDeg(moonOffset(moon(id), days).angleTo(toScene(x, y, z)))
      // Titan's orbit is a little oval, and a circle here.
      expect(off, `${id}, day ${days}`).toBeLessThan(id === 'titan' ? 3.5 : 1.3)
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

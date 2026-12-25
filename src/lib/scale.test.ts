import { afterEach, describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { PLANETS, SUN, findBody } from '../data/bodies'
import { setClock } from './clock'
import { KM_PER_AU, orbitOutlineFrom, orbitPosition } from './orbit'
import { bodyRadius, setTrueScale, shownPosition } from './scale'

afterEach(() => {
  setTrueScale(false)
  setClock(0)
})

describe('true scale', () => {
  it('has the real sizes and distances, in km', () => {
    setTrueScale(true)
    expect(bodyRadius(SUN)).toBe(695_700)
    expect(bodyRadius(findBody('moon')!) * 2).toBeCloseTo(3475, -1)
    const earth = shownPosition('earth')
    expect(earth.length() / KM_PER_AU).toBeCloseTo(0.983, 2)
    // Between the closest and the farthest that our Moon gets.
    const toMoon = shownPosition('moon').distanceTo(earth)
    expect(toMoon).toBeGreaterThan(356_000)
    expect(toMoon).toBeLessThan(407_000)
  })

  it('goes back to the map unchanged', () => {
    const before = shownPosition('titan')
    setTrueScale(true)
    expect(shownPosition('titan').length()).toBeGreaterThan(1e9)
    setTrueScale(false)
    expect(shownPosition('titan')).toEqual(before)
  })
})

describe('orbit lines at true scale', () => {
  it('go through the planet, and stay close to it until they are drawn again', () => {
    for (const planet of PLANETS) {
      const { origin, points } = orbitOutlineFrom(planet.orbit, 9_855, 160)
      // OrbitPath draws them again after a 300th of an orbit.
      for (const later of [0, planet.orbitalPeriodDays / 300]) {
        const place = orbitPosition(planet.orbit, 9_855 + later).sub(origin)
        let nearest = Infinity
        for (let i = 1; i < points.length; i++) {
          const piece = points[i].clone().sub(points[i - 1])
          const part = place.clone().sub(points[i - 1]).dot(piece) / piece.lengthSq()
          const on = points[i - 1].clone().addScaledVector(piece, Math.min(1, Math.max(0, part)))
          nearest = Math.min(nearest, on.distanceTo(place))
        }
        expect(nearest * KM_PER_AU, planet.id).toBeLessThan(planet.diameterKm / 20)
      }
      expect(points[0].distanceTo(points.at(-1)!)).toBeLessThan(1e-9)
    }
  })

  it('start at a point that is exactly zero', () => {
    const { points } = orbitOutlineFrom(PLANETS[7].orbit, 9_855, 160)
    expect(points[160].distanceTo(new Vector3())).toBe(0)
  })
})

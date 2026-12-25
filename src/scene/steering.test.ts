import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { LIGHT_KM_PER_SECOND } from '../lib/light'
import { carriedShare, cruiseSpeed, flightLimit, keepOutside, steerPast, tripSpeed, zoomBetween } from './steering'

describe('flying', () => {
  it('cannot go through a planet, even straight at it', () => {
    const planet = new Vector3(20, 0, 0)
    const closest = flightLimit(0.6)
    const camera = new Vector3(0, 0, 0)
    for (let i = 0; i < 2000; i++) {
      const distance = camera.distanceTo(planet) - 0.6
      camera.x += cruiseSpeed(distance) * 3 * 0.1
      keepOutside(camera, planet, closest)
      expect(camera.x).toBeLessThan(planet.x)
    }
    expect(camera.distanceTo(planet)).toBeCloseTo(closest)
  })

  it('gets out when a planet has moved over the camera', () => {
    const planet = new Vector3(3, 4, 5)
    expect(keepOutside(planet.clone(), planet, 2).distanceTo(planet)).toBeCloseTo(2)
  })

  it('is slower near a planet, and never stuck', () => {
    expect(cruiseSpeed(0.1)).toBeLessThan(cruiseSpeed(10))
    expect(cruiseSpeed(0)).toBeGreaterThan(0)
  })

  it('travels with a planet close by, and not with one far away', () => {
    expect(carriedShare(10, 16)).toBe(1)
    expect(carriedShare(13, 16)).toBeGreaterThan(0)
    expect(carriedShare(13, 16)).toBeLessThan(1)
    expect(carriedShare(30, 16)).toBe(0)
  })
})

describe('a trip at true scale', () => {
  it('takes light as long as it should from the Sun to the Earth, and stops there', () => {
    const minute = LIGHT_KM_PER_SECOND * 60
    const frame = 1 / 60
    let toGo = 149_597_871
    let seconds = 0
    while (toGo > 1000) {
      const step = tripSpeed(toGo, Infinity, minute) * frame
      expect(step).toBeLessThanOrEqual(minute * frame)
      toGo -= step
      seconds += frame
    }
    // At one minute per second, 8 min 19 s take 8.3 seconds, and slowing down a little more.
    expect(seconds).toBeGreaterThan(8.3)
    expect(seconds).toBeLessThan(14)
  })

  it('goes around a body in the way, even straight through its middle', () => {
    const sun = new Vector3(0, 0, 0)
    const radius = 700_000
    for (const miss of [0, 1, 500_000]) {
      const place = new Vector3(-1e8, miss, 0)
      const goal = new Vector3(1e8, 0, 0)
      for (let i = 0; i < 5000 && place.distanceTo(goal) > 1; i++) {
        const aim = steerPast(place, goal.clone(), sun, radius)
        const step = Math.min(100_000, place.distanceTo(goal))
        place.add(aim.sub(place).setLength(step))
        expect(place.length()).toBeGreaterThan(radius * 1.3)
      }
      expect(place.distanceTo(goal)).toBeLessThan(1)
    }
  })

  it('zooms by the same factor in each half of the way', () => {
    const middle = zoomBetween(new Vector3(1e9, 0, 0), new Vector3(0, 1e5, 0), 0.5, new Vector3())
    expect(middle.length()).toBeCloseTo(1e7, -2)
    expect(zoomBetween(new Vector3(5, 1, 0), new Vector3(1, 2, 3), 1, middle).distanceTo(new Vector3(1, 2, 3))).toBeLessThan(1e-9)
  })
})

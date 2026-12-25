import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { LIGHT_KM_PER_SECOND } from '../lib/light'
import { keepOutside, steerPast, tripSpeed, zoomBetween } from './steering'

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

  it('gets out when a body has moved over the camera', () => {
    const planet = new Vector3(3, 4, 5)
    expect(keepOutside(planet.clone(), planet, 2).distanceTo(planet)).toBeCloseTo(2)
  })

  it('zooms by the same factor in each half of the way', () => {
    const middle = zoomBetween(new Vector3(1e9, 0, 0), new Vector3(0, 1e5, 0), 0.5, new Vector3())
    expect(middle.length()).toBeCloseTo(1e7, -2)
    expect(zoomBetween(new Vector3(5, 1, 0), new Vector3(1, 2, 3), 1, middle).distanceTo(new Vector3(1, 2, 3))).toBeLessThan(1e-9)
  })
})

import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { carriedShare, cruiseSpeed, flightLimit, keepOutside } from './steering'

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

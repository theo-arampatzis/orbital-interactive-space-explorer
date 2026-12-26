import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { LIGHT_KM_PER_SECOND } from '../lib/light'
import { ARRIVAL_SECONDS, arrivalSpeed, comeToRest, keepOutside, steerPast, tripSpeed, turnBetween, zoomBetween } from './steering'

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

  it('arrives in one movement, going on from the speed of the trip and never coming back', () => {
    const [distance, view, frame] = [1_000_000, 50_000, 1 / 60]
    const closing = arrivalSpeed(distance, view) / distance
    // The facts can take half the screen, and then the camera stops farther away than it thought.
    for (const end of [view, view * 0.6]) {
      const way = Math.log(distance / end)
      const at = (seconds: number) =>
        distance * (end / distance) ** comeToRest(seconds / ARRIVAL_SECONDS, (closing * ARRIVAL_SECONDS) / way)
      const firstStep = 1 - at(frame) / distance
      expect(firstStep / frame / closing).toBeCloseTo(1, 1)
      for (let seconds = frame; seconds <= ARRIVAL_SECONDS; seconds += frame) {
        expect(at(seconds)).toBeLessThanOrEqual(at(seconds - frame))
        expect(at(seconds)).toBeGreaterThanOrEqual(end * 0.999)
      }
      expect(at(ARRIVAL_SECONDS)).toBeCloseTo(end)
    }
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

describe('turning the camera on the map', () => {
  it('goes the short way round, evenly, even to look the opposite way', () => {
    const at = (degrees: number) => new Vector3(Math.sin((degrees * Math.PI) / 180), 0, Math.cos((degrees * Math.PI) / 180))
    const [from, to] = [at(170).setY(-0.4), at(-20).setY(-0.6)]
    let last = from.clone().normalize()
    let turned = 0
    for (let i = 1; i <= 100; i++) {
      const next = turnBetween(from, to, i / 100, new Vector3())
      const step = (last.angleTo(next) * 180) / Math.PI
      expect(step).toBeLessThan(2)
      turned += step
      last = next
    }
    expect(last.angleTo(to)).toBeLessThan(1e-6)
    expect(turned).toBeLessThan(180)
  })
})

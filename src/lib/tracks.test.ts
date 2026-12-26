import { Line3, Vector3 } from 'three'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { findPlace, type PlaceId } from '../data/bodies'
import saved from '../data/saved/tracks.json'
import { SMALL_WORLDS } from '../data/smallWorlds'
import { SPACECRAFT, findCraft, type CraftId } from '../data/spacecraft'
import { setClock } from './clock'
import { pathOf, thinOut } from './craftPath'
import { LIGHT_KM_PER_SECOND } from './light'
import { KM_PER_AU, orbitOutline } from './orbit'
import { ovalOf, smallWorldPosition } from './ovals'
import {
  bodyRadius,
  compress,
  craftDistances,
  craftFarPosition,
  craftPlainPosition,
  craftPosition,
  setTrueScale,
  shownPosition,
} from './scale'
import { momentDays, setTracks, trackDays, trackPlace, trackSpan } from './tracks'

beforeAll(() => setTracks(saved as never))
afterEach(() => {
  setTrueScale(false)
  setClock(0)
})

/** The smallest distance to the middle of a planet, within a day of a date. */
function closest(id: CraftId, planet: PlaceId, date: string) {
  const craft = findCraft(id)!
  let best = { km: Infinity, days: 0 }
  for (let step = -1440; step <= 1440; step++) {
    const days = momentDays(date) + step / 1440
    const { around, km } = trackPlace(craft, days)
    if (around === planet && km.length() < best.km) best = { km: km.length(), days }
  }
  return best
}

describe('paths of spacecraft', () => {
  // NASA's own figures. Those above the ground have the radius of the planet added.
  it('pass the planets as closely as NASA says', () => {
    const passes: [CraftId, PlaceId, string, number][] = [
      ['voyager1', 'jupiter', '1979-03-05T12:05', 348_890],
      ['voyager2', 'uranus', '1986-01-24T17:59', 107_000],
      ['voyager2', 'neptune', '1989-08-25T03:56', 29_240],
      ['newhorizons', 'pluto', '2015-07-14T11:49', 12_500 + 1_188],
      ['juno', 'earth', '2013-10-09T19:21', 559 + 6_378],
    ]
    for (const [id, planet, date, km] of passes) {
      const pass = closest(id, planet, date)
      expect(Math.abs(pass.km - km) / km, `${id} at ${planet}`).toBeLessThan(0.05)
      expect(Math.abs(pass.days - momentDays(date)) * 1440, `minutes, ${id} at ${planet}`).toBeLessThan(15)
    }
  })

  it('has Voyager 1 one light-day away on the day NASA announced', () => {
    const { earthKm } = craftDistances(findCraft('voyager1')!, momentDays('2026-11-18T10:16'), new Vector3())
    expect(earthKm / LIGHT_KM_PER_SECOND / 86_400).toBeCloseTo(1, 3)
  })

  it('takes Parker to 6.1 million km above the Sun, at 690,000 km per hour', () => {
    const craft = findCraft('parker')!
    const days = momentDays('2024-12-24T11:53')
    const [a, b] = [new Vector3(), new Vector3()]
    const { sunKm } = craftDistances(craft, days, a)
    craftDistances(craft, days + 1 / 1440, b)
    expect((sunKm - 695_700) / 1e6).toBeCloseTo(6.1, 0)
    expect((b.distanceTo(a) * 60) / 1000).toBeGreaterThan(680)
    expect((b.distanceTo(a) * 60) / 1000).toBeLessThan(700)
  })

  it('never jumps, also where a path changes from the Sun to a planet', () => {
    for (const craft of SPACECRAFT) {
      const parts = trackDays(craft.id)
      for (const { days } of parts.slice(1)) {
        const [a, b] = [new Vector3(), new Vector3()]
        craftDistances(craft, days[0] - 0.01, a)
        craftDistances(craft, days[0] + 0.01, b)
        // The app's planets are off by a little. It must stay far too little to see.
        expect(a.distanceTo(b) / a.length(), `${craft.id}, day ${days[0]}`).toBeLessThan(0.004)
      }
    }
  })

  it('covers every moment of every timeline, in order', () => {
    for (const { id, timeline } of SPACECRAFT) {
      const [from, to] = trackSpan(id)
      const days = timeline.map(({ date }) => momentDays(date))
      expect(days, id).toEqual([...days].sort((a, b) => a - b))
      expect(days[0], id).toBeGreaterThan(from - 0.1)
      expect(days.at(-1), id).toBeLessThanOrEqual(to + 0.01)
    }
  })

  it('is near the planet that the timeline names', () => {
    for (const craft of SPACECRAFT) {
      for (const { date, at } of craft.timeline) {
        if (!at) continue
        const days = Math.max(momentDays(date), trackSpan(craft.id)[0])
        expect(trackPlace(craft, days).around, `${craft.id}, ${date}`).toBe(at)
      }
    }
  })
})

describe('spacecraft on the map', () => {
  it('stay clear of the enlarged planets they visit, at every moment', () => {
    for (const craft of SPACECRAFT) {
      for (const { date, at } of craft.timeline) {
        if (!at) continue
        for (const later of [0, 1, 5, 20]) {
          const days = Math.min(Math.max(momentDays(date), trackSpan(craft.id)[0]) + later, trackSpan(craft.id)[1])
          setClock(days)
          const gap = craftPosition(craft, days).distanceTo(shownPosition(at))
          expect(gap, `${craft.id}, ${later} days after ${date}`).toBeGreaterThan(bodyRadius(findPlace(at)!))
        }
      }
    }
  })
})

const piece = new Line3()
const nearest = new Vector3()
function distanceToLine(line: Vector3[], point: Vector3): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    piece.set(line[i - 1], line[i])
    best = Math.min(best, piece.closestPointToPoint(point, true, nearest).distanceTo(point))
  }
  return best
}

describe('the lines of the paths', () => {
  it('have the craft on them, except where a planet is in the way', () => {
    for (const craft of SPACECRAFT) {
      const [from, to] = trackSpan(craft.id)
      for (const closeUp of [true, false]) {
        const lines = pathOf(craft, closeUp)
        for (let i = 0; i <= 500; i++) {
          const days = from + ((to - from) * i) / 500
          const place = closeUp ? craftPosition(craft, days) : craftFarPosition(craft, days)
          setClock(days)
          const atPlanet = craft.visits.some((id) => {
            // Around a planet it is drawn outside of it, while the line follows the planet itself.
            const reach = closeUp ? 8 : bodyRadius(findPlace(id)!) + 0.11
            return shownPosition(id).distanceTo(place) < reach
          })
          if (atPlanet) continue
          const off = Math.min(...lines.map((line) => distanceToLine(line, place)))
          expect(off, `${craft.id}, day ${days}, ${closeUp}`).toBeLessThan(0.1)
        }
      }
    }
  })

  it('have few points, and still follow the path', () => {
    let points = 0
    for (const craft of SPACECRAFT) {
      for (const line of pathOf(craft, false)) points += line.length
      const [from] = trackSpan(craft.id)
      expect(pathOf(craft, false)[0][0].distanceTo(craftPlainPosition(craft, from)), craft.id).toBeLessThan(0.01)
    }
    expect(points).toBeLessThan(8_000)

    const curve = Array.from({ length: 1000 }, (_, i) => new Vector3(Math.cos(i / 160), Math.sin(i / 160), 0))
    const thin = thinOut(curve, 0.001)
    expect(thin.length).toBeLessThan(150)
    // The middle of each chord is where it is farthest from the circle.
    for (let i = 1; i < thin.length; i++) {
      expect(thin[i].clone().add(thin[i - 1]).length() / 2).toBeGreaterThan(0.9985)
    }
  })
})

describe('asteroids and Pluto', () => {
  it('have the distance that NASA gives', () => {
    for (const world of SMALL_WORLDS) {
      const km = ovalOf(world, 9_855).semiMajorAxisAu[0] * KM_PER_AU
      // The Sun itself moves a little, which the oval of far Pluto shows the most.
      expect(Math.abs(km / 1e6 / world.distanceMillionKm - 1), world.id).toBeLessThan(0.08)
    }
  })

  it('brings Apophis to the Earth on 13 April 2029', () => {
    const apophis = SMALL_WORLDS.find(({ id }) => id === 'apophis')!
    setTrueScale(true)
    let best = { km: Infinity, day: 0 }
    for (let hour = -240; hour <= 240; hour++) {
      setClock(momentDays('2029-04-13T21:46') + hour / 24)
      const km = shownPosition('apophis').distanceTo(shownPosition('earth'))
      if (km < best.km) best = { km, day: hour / 24 }
    }
    expect(Math.abs(best.day)).toBeLessThan(1)
    // It really is 38,000 km. The app's Earth is a simpler one, and can be off by a few times that.
    expect(best.km).toBeLessThan(400_000)
    expect(ovalOf(apophis, momentDays('2029-06-01')).semiMajorAxisAu[0]).toBeGreaterThan(1)
  })

  it('never jump, and stay on the line of their orbit', () => {
    for (const world of SMALL_WORLDS) {
      let last = compress(smallWorldPosition(world, -16_000))
      let step = 0
      for (let days = -15_999; days < 18_000; days++) {
        const place = compress(smallWorldPosition(world, days))
        const next = place.distanceTo(last)
        // The Earth really does bend the way of Apophis on that day in 2029.
        const bend = world.id === 'apophis' && Math.abs(days - momentDays('2029-04-13')) < 2
        if (step && !bend) expect(Math.abs(next - step), `${world.id}, day ${days}`).toBeLessThan(0.02)
        step = next
        last = place
      }
      // OrbitPath draws the line again after 60 days.
      for (let days = -14_000; days < 16_000; days += 700) {
        const orbit = ovalOf(world, days)
        if (ovalOf(world, days + 60) !== orbit) continue
        const line = orbitOutline(orbit, days, 256).map(compress)
        const off = distanceToLine(line, compress(smallWorldPosition(world, days + 60)))
        expect(off, `${world.id}, day ${days}`).toBeLessThan(bodyRadius(world) / 2)
      }
    }
  })

  it('moves smoothly from one oval to the next', () => {
    for (const world of SMALL_WORLDS) {
      for (let year = 1960; year < 2045; year += 4) {
        const days = momentDays(`${year}-01-01`)
        const a = smallWorldPosition(world, days, new Vector3())
        const b = smallWorldPosition(world, days + 0.02, new Vector3())
        expect(a.distanceTo(b) / a.length(), `${world.id}, ${year}`).toBeLessThan(0.02)
      }
    }
  })
})

import { Line3, Vector3 } from 'three'
import { findBody, type Planet } from '../data/bodies'
import type { Spacecraft as SpacecraftData } from '../data/spacecraft'
import { craftPlainPosition, craftPosition, planetPosition, sceneDistance } from './scale'
import { momentDays, trackDays } from './tracks'

/** A stay near a planet that is longer than this is an orbit, and not a pass. */
const LONG_STAY_DAYS = 400
/** Between two saved moments the line has a point for every so many days, but not too few or too many. */
const DAYS_PER_POINT = 8
const FEWEST = 16
const MOST = 160
/** Points that move the line by less than this are left out. As parts of the Earth's distance from the Sun. */
const FINE = 0.0006
const FINE_CLOSE_UP = 0.0002

/**
 * The way of a craft from launch to end, as lines of points in the scene. Close up the line
 * leads around the enlarged planets, as the craft does. From afar it is the plain curve.
 */
export function pathOf(craft: SpacecraftData, closeUp: boolean): Vector3[][] {
  const place = closeUp ? craftPosition : craftPlainPosition
  let line: Vector3[] = []
  const lines = [line]
  for (const { around, days } of trackDays(craft.id)) {
    const [first, last] = [days[0], days[days.length - 1]]
    const planet = findBody(around)
    const stays = planet && 'orbit' in planet && last - first > LONG_STAY_DAYS
    const arrival = stays && craft.timeline.find(({ date, at }) => at === around && momentDays(date) >= first)
    const end = arrival ? momentDays(arrival.date) : last
    for (let i = 1; i < days.length && days[i - 1] < end; i++) {
      const gap = Math.min(days[i], end) - days[i - 1]
      const steps = Math.min(MOST, Math.max(FEWEST, Math.ceil(gap / DAYS_PER_POINT)))
      for (let step = 0; step < steps; step++) {
        line.push(place(craft, days[i - 1] + (gap * step) / steps))
      }
    }
    line.push(place(craft, end))
    if (!stays) continue
    // Hundreds of loops would be a tangle. It goes around the Sun with its planet, so show that.
    lines.push((line = []))
    for (let day = end; day < last; day += 30) line.push(planetPosition(planet as Planet, day))
    line.push(planetPosition(planet as Planet, last))
  }
  const tolerance = sceneDistance(1) * (closeUp ? FINE_CLOSE_UP : FINE)
  return lines.filter((points) => points.length > 1).map((points) => thinOut(points, tolerance))
}

const chord = new Line3()
const closest = new Vector3()

/**
 * Leaves out the points that a straight line passes close enough to. Each part of the path keeps
 * the point that is farthest from its chord, and is then split there, until nothing is far off.
 * (This is the Douglas-Peucker method.) Straight stretches need few points, and tight turns many.
 */
export function thinOut(points: Vector3[], tolerance: number): Vector3[] {
  const last = points.length - 1
  const kept = new Set([0, last])
  const parts: [number, number][] = [[0, last]]
  for (let part = parts.pop(); part; part = parts.pop()) {
    const [from, to] = part
    chord.set(points[from], points[to])
    let farthest = 0
    let off = tolerance
    for (let i = from + 1; i < to; i++) {
      const distance = chord.closestPointToPoint(points[i], true, closest).distanceTo(points[i])
      if (distance > off) [farthest, off] = [i, distance]
    }
    if (farthest === 0) continue
    kept.add(farthest)
    parts.push([from, farthest], [farthest, to])
  }
  return points.filter((_, i) => kept.has(i))
}

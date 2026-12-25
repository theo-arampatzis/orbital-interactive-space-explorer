import { Line3, MathUtils, Vector2, Vector3 } from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { BODIES, MOONS, SUN, findBody, type Planet } from '../data/bodies'
import { sharedAxisTilt } from '../lib/axis'
import { setClock } from '../lib/clock'
import { bodyRadius, planetPosition, sceneRadius, shownPosition } from '../lib/scale'
import { viewOf } from './cameraView'

const desktop = { width: 1200, height: 730, shift: new Vector2() }
const phone = { width: 366, height: 650, shift: new Vector2() }
const YEAR = 365.25

afterEach(() => setClock(0))

describe('where the camera stands', () => {
  it('sees Saturn’s rings open in every year, also when the Sun sees them edge-on', () => {
    const saturn = findBody('saturn') as Planet
    const pole = new Vector3(0, 1, 0).applyQuaternion(sharedAxisTilt(saturn.axis))
    for (let year = 0; year < 30; year++) {
      setClock(year * YEAR)
      const above = Math.asin(viewOf('saturn', null, 900, desktop).position.normalize().dot(pole))
      expect(MathUtils.radToDeg(above), `year ${year}`).toBeGreaterThan(20)
    }
  })

  it('looks at the daylight side of every planet and moon', () => {
    setClock(9_855)
    for (const { id } of BODIES) {
      if (id === 'sun') continue
      const toSun = shownPosition(id).negate()
      const angle = viewOf(id, null, 900, desktop).position.angleTo(toSun)
      expect(MathUtils.radToDeg(angle), id).toBeLessThan(75)
    }
  })

  it('is in daylight after a trip from any side, and on the side that the trip came from', () => {
    const toSun = shownPosition('mars').negate()
    const up = new Vector3(0, 1, 0)
    for (let angle = -180; angle < 180; angle += 15) {
      const from = toSun.clone().applyAxisAngle(up, MathUtils.degToRad(angle))
      const { position } = viewOf('mars', null, 900, desktop, false, from)
      expect(MathUtils.radToDeg(position.angleTo(toSun)), `${angle}`).toBeLessThan(65)
      const [left, right] = [from, position].map((point) => point.clone().cross(toSun).y)
      if (Math.abs(angle) % 180 !== 0) expect(left * right, `${angle}`).toBeGreaterThan(0)
    }
  })

  it('never has a planet between the camera and its moon', () => {
    const line = new Line3()
    const nearest = new Vector3()
    for (let day = 0; day < 60; day++) {
      setClock(9_855 + day)
      for (const { id, planetId } of MOONS) {
        const moon = shownPosition(id)
        const planet = shownPosition(planetId)
        line.set(moon, viewOf(id, null, 844, phone).position.add(moon))
        const gap = line.closestPointToPoint(planet, true, nearest).distanceTo(planet)
        expect(gap, `${id}, day ${day}`).toBeGreaterThan(bodyRadius(findBody(planetId)!))
      }
    }
  })

  it('never stands inside a body', () => {
    for (const area of [desktop, phone]) {
      for (const body of BODIES) {
        const view = viewOf(body.id, null, 844, area)
        expect(view.position.length(), body.id).toBeGreaterThan(bodyRadius(body) * 2)
        const fromSun = view.position.clone().add(shownPosition(body.id)).length()
        expect(fromSun, body.id).toBeGreaterThan(sceneRadius(SUN.diameterKm))
      }
    }
  })

  it('fits Neptune’s orbit across a phone', () => {
    const { position } = viewOf(null, null, 844, phone)
    const orbit = planetPosition(findBody('neptune') as Planet, 0).length()
    // Half of the width that a 45 degree camera sees at that distance, within the clear area.
    const seen = position.length() * Math.tan(MathUtils.degToRad(22.5)) * (phone.width / 844)
    expect(seen).toBeGreaterThan(orbit * 0.97)
  })
})

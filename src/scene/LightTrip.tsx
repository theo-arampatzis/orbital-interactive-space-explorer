import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { PlaceId } from '../data/bodies'
import { getClearArea } from '../lib/clearArea'
import { clock, setClock } from '../lib/clock'
import { LIGHT_KM_PER_SECOND, lightDays, lightReach, ship } from '../lib/light'
import { shownPosition } from '../lib/scale'
import { useOrbital } from '../store'
import { bodiesOnScreen, type BodyOnScreen } from './bodiesOnScreen'
import { viewOf } from './cameraView'
import { FRAME_ORDER } from './frameOrder'
import { findNearest, type Nearest } from './nearestBody'
import { arrivalSpeed, keepOutside, steerPast, tripSpeed } from './steering'

/** How quickly the camera turns towards where it is going. */
const TURN = 2
/** The facts will take up to half the screen, so the camera stops farther away than it does without. */
const ROOM_FOR_FACTS = 2
/** "Arrive now" goes on from this many viewing distances away, to see the body come closer. */
const LAST_STRETCH = 15
/** At a slow speed of time that would still be a long way, so then only this many seconds away. */
const LAST_SECONDS = 2
/** The camera sets off and begins to turn over this many seconds, and not at once. */
const SETTING_OFF = 1
const LONGEST_FRAME_SECONDS = 0.1

/** Filled again in each frame. */
const nearest: Nearest = { id: null, position: new Vector3(), radius: 0, distance: 0 }
const place = new Vector3()
const aim = new Vector3()
const obstacle = new Vector3()
const direction = new Vector3()
const matrix = new Matrix4()
const facing = new Quaternion()

/**
 * The trip to a body at true scale: at the speed of light, and slower near the ground. It ends while
 * the body is still small. From there CameraRig brings the camera to its place, in one movement.
 */
export function LightTrip({ to }: { to: PlaceId }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  /** Where the body was in the last frame, and about how far away from it to stop. */
  const trip = useRef<{ place: Vector3; view: number; seconds: number } | null>(null)

  useEffect(() => {
    trip.current = null
    ship.hurry = false
  }, [to])

  useFrame((_, delta) => {
    const { playing, daysPerSecond, arrive } = useOrbital.getState()
    const seconds = Math.min(delta, LONGEST_FRAME_SECONDS)
    trip.current ??= {
      place: shownPosition(to),
      view:
        viewOf(to, null, size.height, getClearArea(size.width, size.height)).position.length() *
        ROOM_FOR_FACTS,
      seconds: 0,
    }
    const { view } = trip.current
    trip.current.seconds += seconds
    const settingOff = Math.min(1, trip.current.seconds / SETTING_OFF)
    const reach = playing ? lightReach(daysPerSecond) : 0

    // The body moves on during the trip, so stay on course for where it is now.
    shownPosition(to, place)
    camera.position.add(aim.copy(place).sub(trip.current.place))

    const hurried = ship.hurry
    if (hurried) {
      ship.hurry = false
      const rest = camera.position.distanceTo(place)
      const stretch = Math.min(view * LAST_STRETCH, playing ? view + reach * LAST_SECONDS : Infinity)
      if (rest > stretch) {
        direction.copy(camera.position).sub(place).setLength(stretch)
        // The trip takes its time, also when nobody watches.
        setClock(clock.days + lightDays(rest - stretch))
        shownPosition(to, place)
        camera.position.copy(place).add(direction)
      }
    }
    trip.current.place.copy(place)

    findNearest(camera.position, nearest)
    const distance = camera.position.distanceTo(place)
    const toGo = Math.max(0, distance - view)
    const inTime = arrivalSpeed(distance, view)
    const speed = Math.min(tripSpeed(toGo, nearest.distance, reach) * settingOff, Math.max(0, inTime))
    aim.copy(place)
    bodiesOnScreen.forEach((body: BodyOnScreen) => {
      if (body.id === to) return
      steerPast(camera.position, aim, body.place.getWorldPosition(obstacle), body.radius)
    })
    const inSight = aim.equals(place)
    direction.copy(aim).sub(camera.position).normalize()
    camera.position.addScaledVector(direction, Math.min(speed * seconds, toGo))
    if (nearest.id) keepOutside(camera.position, nearest.position, nearest.radius * 1.1)

    matrix.lookAt(camera.position, place, camera.up)
    camera.quaternion.slerp(
      facing.setFromRotationMatrix(matrix),
      1 - Math.exp(-TURN * settingOff * seconds),
    )

    ship.kmPerSecond = reach === 0 ? 0 : (speed / reach) * LIGHT_KM_PER_SECOND
    ship.kmToGo = toGo
    ship.closing = speed / distance
    // While time stands still there is no last stretch to watch.
    if ((inSight && speed >= inTime) || (hurried && !playing)) arrive()
  }, FRAME_ORDER.camera)

  return null
}

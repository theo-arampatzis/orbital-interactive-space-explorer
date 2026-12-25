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
import { keepOutside, steerPast, tripSpeed } from './steering'

/** How quickly the camera turns towards where it is going. */
const TURN = 3
/** The trip ends this close to the viewing place, as a part of the distance to the body. */
const CLOSE_ENOUGH = 0.01
/** "Arrive now" goes on from this many viewing distances away, to see the body come closer. */
const LAST_STRETCH = 12
const LONGEST_FRAME_SECONDS = 0.1

/** Filled again in each frame. */
const nearest: Nearest = { id: null, position: new Vector3(), radius: 0, distance: 0 }
const place = new Vector3()
const goal = new Vector3()
const obstacle = new Vector3()
const direction = new Vector3()
const matrix = new Matrix4()
const facing = new Quaternion()

/** The trip to a body at true scale: at the speed of light, and slower near the ground. */
export function LightTrip({ to }: { to: PlaceId }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  /** Where the body was in the last frame, and where to stand, measured from it. */
  const trip = useRef<{ place: Vector3; view: Vector3 } | null>(null)

  useEffect(() => {
    trip.current = null
    ship.hurry = false
  }, [to])

  useFrame((_, delta) => {
    const { playing, daysPerSecond, arrive } = useOrbital.getState()
    const seconds = Math.min(delta, LONGEST_FRAME_SECONDS)
    const findView = () => viewOf(to, null, size.height, getClearArea(size.width, size.height)).position
    trip.current ??= { place: shownPosition(to), view: findView() }

    // The body moves on during the trip, so stay on course for where it is now.
    shownPosition(to, place)
    camera.position.add(goal.copy(place).sub(trip.current.place))
    goal.copy(place).add(trip.current.view)

    const hurried = ship.hurry
    if (hurried) {
      ship.hurry = false
      const rest = camera.position.distanceTo(goal)
      const stretch = trip.current.view.length() * LAST_STRETCH
      if (rest > stretch) {
        direction.copy(camera.position).sub(goal).setLength(stretch)
        // The trip takes its time, also when nobody watches.
        setClock(clock.days + lightDays(rest - stretch))
        shownPosition(to, place)
        trip.current.view = findView()
        goal.copy(place).add(trip.current.view)
        camera.position.copy(goal).add(direction)
      }
    }
    trip.current.place.copy(place)

    findNearest(camera.position, nearest)
    const toGo = camera.position.distanceTo(goal)
    const reach = playing ? lightReach(daysPerSecond) : 0
    const speed = tripSpeed(toGo, nearest.distance, reach)
    direction.copy(goal)
    bodiesOnScreen.forEach((body: BodyOnScreen) => {
      if (body.id === to) return
      steerPast(camera.position, direction, body.place.getWorldPosition(obstacle), body.radius)
    })
    direction.sub(camera.position).normalize()
    camera.position.addScaledVector(direction, Math.min(speed * seconds, toGo))
    if (nearest.id) keepOutside(camera.position, nearest.position, nearest.radius * 1.1)

    matrix.lookAt(camera.position, place, camera.up)
    camera.quaternion.slerp(facing.setFromRotationMatrix(matrix), 1 - Math.exp(-TURN * seconds))

    ship.kmPerSecond = reach === 0 ? 0 : (speed / reach) * LIGHT_KM_PER_SECOND
    ship.kmToGo = toGo
    // While time stands still there is no last stretch to watch.
    if (toGo < trip.current.view.length() * CLOSE_ENOUGH || (hurried && !playing)) arrive()
  }, FRAME_ORDER.camera)

  return null
}

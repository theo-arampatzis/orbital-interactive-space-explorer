import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector2, Vector3 } from 'three'
import type { PlaceId } from '../data/bodies'
import { getClearArea } from '../lib/clearArea'
import { ship } from '../lib/light'
import { shownPosition } from '../lib/scale'
import { useOrbital } from '../store'
import { maxDistance, viewOf, type View } from './cameraView'
import { FRAME_ORDER } from './frameOrder'
import { ARRIVAL_SECONDS, comeToRest, turnBetween, zoomBetween } from './steering'

const FLIGHT_SECONDS = 1.8
/** Someone who takes hold of the camera after this part of a flight has arrived all the same. */
const ALMOST_THERE = 0.85
/** After a pause in drawing the first frame would seem very long, and skip part of the flight. */
const LONGEST_FRAME_SECONDS = 0.1

/** Filled again in each frame, so that a moving camera leaves nothing to clean up. */
const scratch = {
  place: new Vector3(),
  fromBody: new Vector3(),
  toBody: new Vector3(),
  fromPoint: new Vector3(),
  toPoint: new Vector3(),
  pivot: new Vector3(),
  fromLook: new Vector3(),
  toLook: new Vector3(),
  matrix: new Matrix4(),
  turn: new Quaternion(),
  aside: new Quaternion(),
}
const STRAIGHT = new Quaternion()

interface Flight {
  from: View
  fromTurn: Quaternion
  to: View | null
  progress: number
  /** After a trip, how fast the camera was coming nearer. The flight goes on from that speed. */
  closing: number | null
  /** At true scale, how far the camera looks past its goal at the start. */
  lookingAside: Quaternion | null
}

/** Slides the finished picture sideways or up without turning the camera. */
function shiftPicture(camera: PerspectiveCamera, width: number, height: number, shift: Vector2) {
  camera.setViewOffset(width, height, shift.x, shift.y, width, height)
}

/** Mouse and touch controls, the flight to a new selection, and following it. */
export function CameraRig() {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const viewRequest = useOrbital((state) => state.viewRequest)

  // Kept in a ref, not React state: it changes on every frame, and React
  // should not re-render the page 60 times a second.
  const flight = useRef<Flight | null>(null)
  const shift = useRef(new Vector2())
  const trueScale = useOrbital((state) => state.trueScale)
  /** True while LightTrip moves the camera. */
  const travelling = useOrbital((state) => state.tripTo !== null)
  const lastScale = useRef(trueScale)
  /** Meanwhile, where the picture slides to. Measured once the panels have moved. */
  const tripShift = useRef<Vector2 | null>(null)
  /** The body the camera travels with, and where that body was last frame. */
  const followed = useRef<{ id: PlaceId | null; position: Vector3 }>({
    id: null,
    position: new Vector3(),
  })

  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    const skipFlight =
      viewRequest === 0 ||
      // Between two scales there is no way to fly. A place in one means nothing in the other.
      lastScale.current !== trueScale ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    lastScale.current = trueScale
    const { arriving: afterTrip, selectedId } = useOrbital.getState()
    if (afterTrip) {
      // The trip kept up with this body, so go on from there.
      followed.current.id = selectedId
      shownPosition(selectedId, followed.current.position)
    }
    // Where that body was drawn last, because the date may have jumped since then.
    const leaving = followed.current.position
    if (tripShift.current) {
      // Look ahead as far as the next stop is, so that the view turns to it evenly.
      const distance = camera.position.distanceTo(shownPosition(selectedId))
      camera.getWorldDirection(orbit.target).multiplyScalar(distance).add(camera.position)
      tripShift.current = null
    }
    flight.current = {
      from: {
        bodyId: followed.current.id,
        target: orbit.target.clone().sub(leaving),
        position: camera.position.clone().sub(leaving),
        minDistance: 0,
        shift: shift.current.clone(),
      },
      fromTurn: camera.quaternion.clone(),
      // Worked out on the first frame, once the facts panel is on the page.
      to: null,
      progress: skipFlight ? 1 : 0,
      closing: afterTrip ? ship.closing : null,
      lookingAside: null,
    }
    orbit.minDistance = 0
  }, [viewRequest, camera, trueScale])

  // Turning a phone or resizing the window moves the panels, so centre again.
  useEffect(() => {
    if (flight.current) flight.current.to = null
    tripShift.current = null
    shift.current.copy(getClearArea(size.width, size.height).shift)
    shiftPicture(camera, size.width, size.height, shift.current)
  }, [size, camera])

  function endFlight() {
    if (!flight.current || !controls.current) return
    controls.current.minDistance = flight.current.to?.minDistance ?? 0
    const { selectedId, replay } = useOrbital.getState()
    // A whole mission is seen from far away, with the Sun in the middle.
    const id = replay ? null : selectedId
    followed.current.id = id
    shownPosition(id, followed.current.position)
    // The facts open now, also for someone who takes hold of the camera early.
    useOrbital.getState().endMove(flight.current.progress > ALMOST_THERE || flight.current.closing !== null)
    flight.current = null
  }

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!orbit) return

    // LightTrip moves the camera. Only the slide of the picture is left to do here.
    if (travelling) {
      flight.current = null
      followed.current.id = null
      followed.current.position.set(0, 0, 0)
      const goal = (tripShift.current ??= getClearArea(size.width, size.height).shift)
      if (shift.current.distanceTo(goal) < 0.5) shift.current.copy(goal)
      else {
        shift.current.lerp(goal, 1 - Math.exp(-5 * Math.min(delta, LONGEST_FRAME_SECONDS)))
        invalidate()
      }
      shiftPicture(camera, size.width, size.height, shift.current)
      return
    }

    if (!flight.current) {
      // Move the camera exactly as far as its planet moved. The view keeps its
      // angle and zoom, and dragging works as if the planet stood still.
      const position = shownPosition(followed.current.id, scratch.place)
      const moved = scratch.toPoint.copy(position).sub(followed.current.position)
      orbit.target.add(moved)
      camera.position.add(moved)
      followed.current.position.copy(position)
      return
    }
    // While paused, a frame is drawn only when something asks for it.
    invalidate()

    const { from, closing } = flight.current
    const to = (flight.current.to ??= viewOf(
      useOrbital.getState().selectedId,
      useOrbital.getState().eclipse,
      size.height,
      getClearArea(size.width, size.height),
      useOrbital.getState().replay,
      closing === null ? undefined : from.position,
    ))
    const seconds = Math.min(delta, LONGEST_FRAME_SECONDS)
    const progress = Math.min(1, flight.current.progress + seconds / (closing === null ? FLIGHT_SECONDS : ARRIVAL_SECONDS))
    flight.current.progress = progress

    // Both ends of the flight may be moving, so find them again in every frame.
    const fromBody = shownPosition(from.bodyId, scratch.fromBody)
    followed.current.position.copy(fromBody)
    const toBody = shownPosition(to.bodyId, scratch.toBody)
    const fromTarget = scratch.fromPoint.copy(from.target).add(fromBody)
    const toTarget = scratch.toPoint.copy(to.target).add(toBody)
    const span = fromTarget.distanceTo(toTarget)

    const eased = MathUtils.smootherstep(progress, 0, 1)
    shift.current.lerpVectors(from.shift, to.shift, eased)
    shiftPicture(camera, size.width, size.height, shift.current)

    if (trueScale) {
      // The way is millions of times longer than the planet is wide. So this zooms, by the same
      // factor in each moment, and all of the way in or out can be seen.
      const pivot = scratch.pivot.copy(to.bodyId || !from.bodyId ? toBody : fromBody)
      const start = fromBody.add(from.position).sub(pivot)
      const end = toBody.add(to.position).sub(pivot)
      let nearer = eased
      if (closing !== null) {
        // The speed at the start, compared to what the way still to go needs on average.
        const average = Math.log(start.length() / end.length()) / ARRIVAL_SECONDS
        nearer = comeToRest(progress, average > 0 ? closing / average : 0)
      }
      // Look at the goal all the way, so that it grows in one place. Only the direction in which the
      // camera looked before has to fade out.
      const look = () =>
        scratch.turn.setFromRotationMatrix(scratch.matrix.lookAt(camera.position, toTarget, camera.up))
      flight.current.lookingAside ??= look().clone().invert().multiply(flight.current.fromTurn)
      zoomBetween(start, end, nearer, camera.position, eased).add(pivot)
      camera.quaternion.copy(look()).multiply(scratch.aside.slerpQuaternions(flight.current.lookingAside, STRAIGHT, eased))
      if (progress === 1) orbit.target.copy(toTarget)
      else {
        // The controls make the camera look at their target, so keep it straight ahead.
        const distance = camera.position.distanceTo(toTarget)
        camera.getWorldDirection(orbit.target).multiplyScalar(distance).add(camera.position)
      }
      orbit.update()
      if (progress === 1) endFlight()
      return
    }

    camera.position.lerpVectors(
      fromBody.add(from.position),
      toBody.add(to.position),
      eased,
    )
    // Rise a little mid-flight, so the path goes over the Sun and not through it.
    camera.position.y += Math.sin(Math.PI * eased) * span * 0.3
    // Turn evenly from the old view to the new one. A point to look at that moves from one body to the
    // other could pass close by the camera, which would then swing round in an instant.
    if (progress === 1) orbit.target.copy(toTarget)
    else {
      const distance = camera.position.distanceTo(toTarget)
      turnBetween(
        scratch.fromLook.copy(from.target).sub(from.position),
        scratch.toLook.copy(to.target).sub(to.position),
        eased,
        orbit.target,
      )
      orbit.target.multiplyScalar(distance).add(camera.position)
    }
    orbit.update()

    if (progress === 1) endFlight()
  }, FRAME_ORDER.camera)

  return (
    <OrbitControls
      ref={controls}
      maxDistance={maxDistance()}
      enabled={!travelling}
      // Taking hold of the camera always wins over an ongoing flight.
      onStart={endFlight}
    />
  )
}

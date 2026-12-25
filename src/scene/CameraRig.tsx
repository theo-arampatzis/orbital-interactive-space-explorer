import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector2, Vector3 } from 'three'
import type { BodyId } from '../data/bodies'
import { getClearArea } from '../lib/clearArea'
import { shownPosition } from '../lib/scale'
import { useOrbital } from '../store'
import { MAX_DISTANCE, viewOf, type View } from './cameraView'
import { FRAME_ORDER } from './frameOrder'

const FLIGHT_SECONDS = 1.8
/** After a pause in drawing the first frame would seem very long, and skip part of the flight. */
const LONGEST_FRAME_SECONDS = 0.1

/** Filled again in each frame, so that a moving camera leaves nothing to clean up. */
const scratch = {
  place: new Vector3(),
  fromBody: new Vector3(),
  toBody: new Vector3(),
  fromPoint: new Vector3(),
  toPoint: new Vector3(),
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
  const flight = useRef<{ from: View; to: View | null; progress: number } | null>(null)
  const shift = useRef(new Vector2())
  const flying = useOrbital((state) => state.flying)
  /** While flying, where the picture slides to. Measured once the panels have moved. */
  const flyingShift = useRef<Vector2 | null>(null)
  /** The body the camera travels with, and where that body was last frame. */
  const followed = useRef<{ id: BodyId | null; position: Vector3 }>({
    id: null,
    position: new Vector3(),
  })

  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    const skipFlight =
      viewRequest === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Where that body was drawn last, because the date may have jumped since then.
    const leaving = followed.current.position
    if (flyingShift.current) {
      // Look ahead as far as the next stop is, so that the view turns to it evenly.
      const distance = camera.position.distanceTo(shownPosition(useOrbital.getState().selectedId))
      camera.getWorldDirection(orbit.target).multiplyScalar(distance).add(camera.position)
      flyingShift.current = null
    }
    flight.current = {
      from: {
        bodyId: followed.current.id,
        target: orbit.target.clone().sub(leaving),
        position: camera.position.clone().sub(leaving),
        minDistance: 0,
        shift: shift.current.clone(),
      },
      // Worked out on the first frame, once the facts panel is on the page.
      to: null,
      progress: skipFlight ? 1 : 0,
    }
    orbit.minDistance = 0
  }, [viewRequest, camera])

  // Turning a phone or resizing the window moves the panels, so centre again.
  useEffect(() => {
    if (flight.current) flight.current.to = null
    flyingShift.current = null
    shift.current.copy(getClearArea(size.width, size.height).shift)
    shiftPicture(camera, size.width, size.height, shift.current)
  }, [size, camera])

  function endFlight() {
    if (!flight.current || !controls.current) return
    controls.current.minDistance = flight.current.to?.minDistance ?? 0
    const id = useOrbital.getState().selectedId
    followed.current.id = id
    shownPosition(id, followed.current.position)
    flight.current = null
  }

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!orbit) return

    // FreeFlight moves the camera. Only the slide of the picture is left to do here.
    if (useOrbital.getState().flying) {
      flight.current = null
      followed.current.id = null
      followed.current.position.set(0, 0, 0)
      const goal = (flyingShift.current ??= getClearArea(size.width, size.height).shift)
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

    const { from } = flight.current
    const to = (flight.current.to ??= viewOf(
      useOrbital.getState().selectedId,
      useOrbital.getState().eclipse,
      size.height,
      getClearArea(size.width, size.height),
    ))
    const seconds = Math.min(delta, LONGEST_FRAME_SECONDS)
    const progress = Math.min(1, flight.current.progress + seconds / FLIGHT_SECONDS)
    flight.current.progress = progress

    // Both ends of the flight may be moving, so find them again in every frame.
    const fromBody = shownPosition(from.bodyId, scratch.fromBody)
    followed.current.position.copy(fromBody)
    const toBody = shownPosition(to.bodyId, scratch.toBody)
    const fromTarget = scratch.fromPoint.copy(from.target).add(fromBody)
    const toTarget = scratch.toPoint.copy(to.target).add(toBody)
    const span = fromTarget.distanceTo(toTarget)

    const eased = MathUtils.smootherstep(progress, 0, 1)
    orbit.target.lerpVectors(fromTarget, toTarget, eased)
    camera.position.lerpVectors(
      fromBody.add(from.position),
      toBody.add(to.position),
      eased,
    )
    // Rise a little mid-flight, so the path goes over the Sun and not through it.
    camera.position.y += Math.sin(Math.PI * eased) * span * 0.3
    shift.current.lerpVectors(from.shift, to.shift, eased)
    shiftPicture(camera, size.width, size.height, shift.current)
    orbit.update()

    if (progress === 1) endFlight()
  }, FRAME_ORDER.camera)

  return (
    <OrbitControls
      ref={controls}
      maxDistance={MAX_DISTANCE}
      enabled={!flying}
      // Taking hold of the camera always wins over an ongoing flight.
      onStart={endFlight}
    />
  )
}

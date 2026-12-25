import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector2, Vector3 } from 'three'
import type { BodyId } from '../data/bodies'
import { getClearArea, type ClearArea } from '../lib/clearArea'
import { bodyPlacement } from '../lib/scale'
import { useOrbital } from '../store'

const FLIGHT_SECONDS = 1.8
// Chosen so that no planet starts hidden behind the Sun or another planet.
const OVERVIEW_DIRECTION = new Vector3(-0.34, 0.58, 0.94).normalize()
// On a tall screen the outer planets go to the front, where there is room.
const TALL_OVERVIEW_DIRECTION = new Vector3(0.64, 0.75, 0.77).normalize()
const OVERVIEW_DISTANCE = 84
const MAX_DISTANCE = 240
const UP = new Vector3(0, 1, 0)

interface View {
  target: Vector3
  position: Vector3
  minDistance: number
  /** How far to slide the picture, in pixels, to centre it between the panels. */
  shift: Vector2
}

/** Works out where the camera should stand to look at a body, or at everything. */
function viewOf(id: BodyId | null, screenHeight: number, clear: ClearArea): View {
  const tall = clear.width < clear.height
  const overview = tall ? TALL_OVERVIEW_DIRECTION : OVERVIEW_DIRECTION

  if (id === null) {
    // In a narrow space stand further back, but not so far that planets vanish.
    const fit = (Math.min(1.9, Math.max(1, clear.height / clear.width)) * screenHeight) / clear.height
    return {
      target: new Vector3(),
      position: overview.clone().multiplyScalar(Math.min(OVERVIEW_DISTANCE * fit, MAX_DISTANCE)),
      minDistance: 7,
      shift: clear.shift,
    }
  }

  const { position: target, radius } = bodyPlacement(id)
  // For a planet, stand partly on the Sun's side so its daylight half is in view.
  const direction =
    id === 'sun'
      ? overview.clone()
      : target.clone().negate().normalize().applyAxisAngle(UP, 0.9).setY(0.5).normalize()
  const fit = screenHeight / Math.min(clear.width, clear.height)

  return {
    target,
    position: direction.multiplyScalar(radius * 7 * fit).add(target),
    minDistance: radius * 1.5,
    shift: clear.shift,
  }
}

/** Slides the finished picture sideways or up without turning the camera. */
function shiftPicture(camera: PerspectiveCamera, width: number, height: number, shift: Vector2) {
  camera.setViewOffset(width, height, shift.x, shift.y, width, height)
}

/** Mouse and touch controls, plus the flight to whatever was just selected. */
export function CameraRig() {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const size = useThree((state) => state.size)
  const viewRequest = useOrbital((state) => state.viewRequest)

  // Kept in a ref, not React state: it changes on every frame, and React
  // should not re-render the page 60 times a second.
  const flight = useRef<{ from: View; to: View | null; progress: number } | null>(null)
  const shift = useRef(new Vector2())

  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    const skipFlight =
      viewRequest === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    flight.current = {
      from: {
        target: orbit.target.clone(),
        position: camera.position.clone(),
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
    shift.current.copy(getClearArea(size.width, size.height).shift)
    shiftPicture(camera, size.width, size.height, shift.current)
  }, [size, camera])

  function endFlight() {
    if (!flight.current || !controls.current) return
    controls.current.minDistance = flight.current.to?.minDistance ?? 0
    flight.current = null
  }

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!flight.current || !orbit) return
    const { from } = flight.current
    const to = (flight.current.to ??= viewOf(
      useOrbital.getState().selectedId,
      size.height,
      getClearArea(size.width, size.height),
    ))
    const progress = Math.min(1, flight.current.progress + delta / FLIGHT_SECONDS)
    flight.current.progress = progress

    const eased = MathUtils.smootherstep(progress, 0, 1)
    orbit.target.lerpVectors(from.target, to.target, eased)
    camera.position.lerpVectors(from.position, to.position, eased)
    // Rise a little mid-flight, so the path goes over the Sun and not through it.
    camera.position.y += Math.sin(Math.PI * eased) * from.target.distanceTo(to.target) * 0.3
    shift.current.lerpVectors(from.shift, to.shift, eased)
    shiftPicture(camera, size.width, size.height, shift.current)
    orbit.update()

    if (progress === 1) endFlight()
  })

  return (
    <OrbitControls
      ref={controls}
      maxDistance={MAX_DISTANCE}
      // Taking hold of the camera always wins over an ongoing flight.
      onStart={endFlight}
    />
  )
}

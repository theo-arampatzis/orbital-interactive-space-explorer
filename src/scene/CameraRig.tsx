import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector2, Vector3 } from 'three'
import { findBody, moonsOf, type BodyId, type Moon, type Planet } from '../data/bodies'
import { placeToVector, type Eclipse } from '../lib/eclipses'
import { getClearArea, type ClearArea } from '../lib/clearArea'
import { bodyRadius, sceneMoonDistance, shownPosition } from '../lib/scale'
import { useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'

const FLIGHT_SECONDS = 1.8
const OVERVIEW_DIRECTION = new Vector3(-0.34, 0.58, 0.94).normalize()
// Seen from higher up, the orbits fill a tall screen better.
const TALL_OVERVIEW_DIRECTION = new Vector3(0.64, 0.75, 0.77).normalize()
const OVERVIEW_DISTANCE = 116
const MAX_DISTANCE = 360
const UP = new Vector3(0, 1, 0)

interface View {
  /** The body this view travels with. The two points below are measured from it. */
  bodyId: BodyId | null
  target: Vector3
  position: Vector3
  minDistance: number
  /** How far to slide the picture, in pixels, to centre it between the panels. */
  shift: Vector2
}

/** Works out where the camera should stand to look at a body, or at everything. */
function viewOf(
  id: BodyId | null,
  eclipse: Eclipse | null,
  screenHeight: number,
  clear: ClearArea,
): View {
  const tall = clear.width < clear.height
  const overview = tall ? TALL_OVERVIEW_DIRECTION : OVERVIEW_DIRECTION

  if (id === null) {
    // In a narrow space stand further back, but not so far that planets vanish.
    const fit = (Math.min(1.9, Math.max(1, clear.height / clear.width)) * screenHeight) / clear.height
    return {
      bodyId: id,
      target: new Vector3(),
      position: overview.clone().multiplyScalar(Math.min(OVERVIEW_DISTANCE * fit, MAX_DISTANCE)),
      minDistance: 7,
      shift: clear.shift,
    }
  }

  const body = findBody(id)!
  const radius = bodyRadius(body)
  // Stand back far enough to have a planet's moons in the picture too.
  const widest = Math.max(
    0,
    ...moonsOf(id).map((moon: Moon) => sceneMoonDistance(body as Planet, moon.distanceKm)),
  )
  const distance = eclipse ? radius * 5.5 : Math.max(radius * 7, widest * 2.9)
  // For a planet or moon, stand partly on the Sun's side so its daylight half is in view.
  const direction =
    id === 'sun'
      ? overview.clone()
      : eclipse
        ? eclipseDirection(eclipse)
        : shownPosition(id).negate().normalize().applyAxisAngle(UP, 0.9).setY(0.5).normalize()
  const fit = screenHeight / Math.min(clear.width, clear.height)

  return {
    bodyId: id,
    target: new Vector3(),
    position: direction.multiplyScalar(distance * fit),
    minDistance: radius * 1.2 + 0.03,
    shift: clear.shift,
  }
}

/** Where to stand for an eclipse: facing the shadow, but to the side, clear of the other body. */
function eclipseDirection(eclipse: Eclipse): Vector3 {
  const sunward = shownPosition(eclipse.kind === 'solar' ? 'earth' : 'moon').negate().normalize()
  if (eclipse.kind === 'lunar') return sunward.applyAxisAngle(UP, 0.65).setY(0.3).normalize()
  const side = new Vector3().crossVectors(UP, sunward)
  return placeToVector(eclipse.latitude, eclipse.longitude, eclipse.peak)
    .addScaledVector(side, 0.4)
    .addScaledVector(UP, 0.25)
    .normalize()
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
  const viewRequest = useOrbital((state) => state.viewRequest)

  // Kept in a ref, not React state: it changes on every frame, and React
  // should not re-render the page 60 times a second.
  const flight = useRef<{ from: View; to: View | null; progress: number } | null>(null)
  const shift = useRef(new Vector2())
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
    shift.current.copy(getClearArea(size.width, size.height).shift)
    shiftPicture(camera, size.width, size.height, shift.current)
  }, [size, camera])

  function endFlight() {
    if (!flight.current || !controls.current) return
    controls.current.minDistance = flight.current.to?.minDistance ?? 0
    const id = useOrbital.getState().selectedId
    followed.current = { id, position: shownPosition(id) }
    flight.current = null
  }

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!orbit) return

    if (!flight.current) {
      // Move the camera exactly as far as its planet moved. The view keeps its
      // angle and zoom, and dragging works as if the planet stood still.
      const position = shownPosition(followed.current.id)
      const moved = position.clone().sub(followed.current.position)
      orbit.target.add(moved)
      camera.position.add(moved)
      followed.current.position = position
      return
    }

    const { from } = flight.current
    const to = (flight.current.to ??= viewOf(
      useOrbital.getState().selectedId,
      useOrbital.getState().eclipse,
      size.height,
      getClearArea(size.width, size.height),
    ))
    const progress = Math.min(1, flight.current.progress + delta / FLIGHT_SECONDS)
    flight.current.progress = progress

    // Both ends of the flight may be moving, so find them again in every frame.
    const fromBody = shownPosition(from.bodyId)
    followed.current.position = fromBody
    const toBody = shownPosition(to.bodyId)
    const fromTarget = from.target.clone().add(fromBody)
    const toTarget = to.target.clone().add(toBody)

    const eased = MathUtils.smootherstep(progress, 0, 1)
    orbit.target.lerpVectors(fromTarget, toTarget, eased)
    camera.position.lerpVectors(
      from.position.clone().add(fromBody),
      to.position.clone().add(toBody),
      eased,
    )
    // Rise a little mid-flight, so the path goes over the Sun and not through it.
    camera.position.y += Math.sin(Math.PI * eased) * fromTarget.distanceTo(toTarget) * 0.3
    shift.current.lerpVectors(from.shift, to.shift, eased)
    shiftPicture(camera, size.width, size.height, shift.current)
    orbit.update()

    if (progress === 1) endFlight()
  }, FRAME_ORDER.camera)

  return (
    <OrbitControls
      ref={controls}
      maxDistance={MAX_DISTANCE}
      // Taking hold of the camera always wins over an ongoing flight.
      onStart={endFlight}
    />
  )
}

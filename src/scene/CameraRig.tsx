import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import type { BodyId } from '../data/bodies'
import { bodyPlacement } from '../lib/scale'
import { useOrbital } from '../store'

const FLIGHT_SECONDS = 1.8
// Chosen so that no planet starts hidden behind the Sun or another planet.
const OVERVIEW_DIRECTION = new Vector3(-0.34, 0.58, 0.94).normalize()
// On a tall screen the outer planets go to the front, where there is room.
const TALL_OVERVIEW_DIRECTION = new Vector3(0.64, 0.75, 0.77).normalize()
const OVERVIEW_DISTANCE = 84
const UP = new Vector3(0, 1, 0)

interface View {
  target: Vector3
  position: Vector3
  minDistance: number
}

/** Works out where the camera should stand to look at a body, or at everything. */
function viewOf(id: BodyId | null, aspect: number): View {
  // On a tall phone screen the view is narrow, so stand further back.
  const fit = 1 / Math.min(1, aspect)

  const overview = aspect < 1 ? TALL_OVERVIEW_DIRECTION : OVERVIEW_DIRECTION

  if (id === null) {
    return {
      target: new Vector3(),
      position: overview.clone().multiplyScalar(OVERVIEW_DISTANCE * Math.min(fit, 1.9)),
      minDistance: 7,
    }
  }

  const { position: target, radius } = bodyPlacement(id)
  // For a planet, stand partly on the Sun's side so its daylight half is in view.
  const direction =
    id === 'sun'
      ? overview.clone()
      : target.clone().negate().normalize().applyAxisAngle(UP, 0.9).setY(0.5).normalize()

  return {
    target,
    position: direction.multiplyScalar(radius * 7 * fit).add(target),
    minDistance: radius * 1.5,
  }
}

/** Mouse and touch controls, plus the flight to whatever was just selected. */
export function CameraRig() {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((state) => state.camera)
  const getState = useThree((state) => state.get)
  const viewRequest = useOrbital((state) => state.viewRequest)

  // Kept in a ref, not React state: it changes on every frame, and React
  // should not re-render the page 60 times a second.
  const flight = useRef<{ from: View; to: View; progress: number } | null>(null)

  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    const { size } = getState()
    const to = viewOf(useOrbital.getState().selectedId, size.width / size.height)

    const skipFlight =
      viewRequest === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    flight.current = {
      from: { target: orbit.target.clone(), position: camera.position.clone(), minDistance: 0 },
      to,
      progress: skipFlight ? 1 : 0,
    }
    orbit.minDistance = 0
  }, [viewRequest, camera, getState])

  function endFlight() {
    if (!flight.current || !controls.current) return
    controls.current.minDistance = flight.current.to.minDistance
    flight.current = null
  }

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!flight.current || !orbit) return
    const { from, to } = flight.current
    const progress = Math.min(1, flight.current.progress + delta / FLIGHT_SECONDS)
    flight.current.progress = progress

    const eased = MathUtils.smootherstep(progress, 0, 1)
    orbit.target.lerpVectors(from.target, to.target, eased)
    camera.position.lerpVectors(from.position, to.position, eased)
    // Rise a little mid-flight, so the path goes over the Sun and not through it.
    camera.position.y += Math.sin(Math.PI * eased) * from.target.distanceTo(to.target) * 0.3
    orbit.update()

    if (progress === 1) endFlight()
  })

  return (
    <OrbitControls
      ref={controls}
      maxDistance={190}
      // Taking hold of the camera always wins over an ongoing flight.
      onStart={endFlight}
    />
  )
}

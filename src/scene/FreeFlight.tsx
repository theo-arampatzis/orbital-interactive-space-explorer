import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Euler, MathUtils, Vector3 } from 'three'
import { planetIdOf, type BodyId } from '../data/bodies'
import { LIGHT_KM_PER_SECOND, lightReach, ship } from '../lib/light'
import { holdKey, letGo, pilotPush } from '../lib/pilot'
import { useOrbital } from '../store'
import { bodiesOnScreen } from './bodiesOnScreen'
import { maxDistance } from './cameraView'
import { FRAME_ORDER } from './frameOrder'
import { findNearest, neighbourhoodOf, reachOf, type Home, type Nearest } from './nearestBody'
import { CLICK_TOLERANCE_PX } from './SelectableBody'
import { carriedShare, cruiseSpeed, flightLimit, keepOutside, reachAtTakeOff } from './steering'

/** A turn of the view for each pixel of a drag, in radians. */
const TURN_PER_PIXEL = 0.0032
/** Straight up or down would leave no way to tell which way round the picture goes. */
const STEEPEST = MathUtils.degToRad(88)
/** How quickly the speed follows the controls, and how quickly a turn of the wheel fades. */
const RESPONSE = 6
const WHEEL_FADE = 5
const WHEEL_PUSH = 0.006
/** Below this part of full speed it counts as standing still. */
const STILL = 0.001
/** Within this many radii of the ground of a moon, the camera travels with it. */
const MOON_REACH = 5
/** After a pause in drawing the first frame would seem very long, and jump ahead. */
const LONGEST_FRAME_SECONDS = 0.1

/** Filled again in each frame. */
const nearest: Nearest = { id: null, position: new Vector3(), radius: 0, distance: 0 }
const wanted = new Vector3()
const step = new Vector3()

/** Typing a date, choosing from a menu or reading a window must not fly the camera. */
const isBusy = (target: EventTarget | null) =>
  target instanceof Element && target.closest('input, select, textarea, dialog') !== null

/** The camera while flying: keys, thumb stick or wheel to move, and a drag to look around. */
export function FreeFlight() {
  const camera = useThree((state) => state.camera)
  const stage = useThree((state) => state.events.connected) as HTMLElement | undefined
  const invalidate = useThree((state) => state.invalidate)
  const look = useRef(new Euler(0, 0, 0, 'YXZ'))
  /** The push being felt now. It follows the controls gently. */
  const push = useRef(new Vector3())
  const wheel = useRef(0)
  /** The body that took the camera along in the last frame, and where it was. */
  const beside = useRef<{ id: BodyId | null; position: Vector3 }>({ id: null, position: new Vector3() })

  const home = useRef<Home>({ id: null, reach: 0 })

  // Start by looking the way the camera already looks, near the body it was visiting.
  useEffect(() => {
    look.current.setFromQuaternion(camera.quaternion)
    look.current.z = 0
    const from = bodiesOnScreen.get(useOrbital.getState().nearId!)
    if (!from) return
    const distance = from.place.getWorldPosition(beside.current.position).distanceTo(camera.position)
    beside.current.id = from.id
    home.current = { id: from.id, reach: reachAtTakeOff(distance, from.radius) }
  }, [camera])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === 'keydown'
      if (down && (event.ctrlKey || event.metaKey || event.altKey || isBusy(event.target))) return
      if (!holdKey(event.code, down)) return
      // The arrow keys would also scroll the list.
      event.preventDefault()
      invalidate()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', letGo)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', letGo)
      letGo()
    }
  }, [invalidate])

  useEffect(() => {
    if (!stage) return
    /** The finger or mouse that turns the view. A second finger may be on the thumb stick. */
    let drag: { id: number; x: number; y: number; moved: number } | null = null

    const onDown = (event: PointerEvent) => {
      drag ??= { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 }
    }
    const onMove = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return
      const right = event.clientX - drag.x
      const down = event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
      drag.moved += Math.abs(right) + Math.abs(down)
      // The sky follows the finger, so the view turns the other way.
      look.current.y += right * TURN_PER_PIXEL
      look.current.x = MathUtils.clamp(look.current.x + down * TURN_PER_PIXEL, -STEEPEST, STEEPEST)
      invalidate()
    }
    const onUp = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return
      // The name under the finger moved along with it. Letting go there is not a click on it.
      if (drag.moved > CLICK_TOLERANCE_PX) {
        const stop = (click: Event) => click.stopPropagation()
        stage.addEventListener('click', stop, { capture: true, once: true })
        setTimeout(() => stage.removeEventListener('click', stop, { capture: true }))
      }
      drag = null
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      wheel.current = MathUtils.clamp(wheel.current - event.deltaY * WHEEL_PUSH, -2, 2)
      invalidate()
    }

    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('wheel', onWheel, { passive: false })
    // On the window, so that a drag goes on over the panels.
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [stage, invalidate])

  useFrame((_, delta) => {
    const { playing, daysPerSecond, trueScale } = useOrbital.getState()
    const seconds = Math.min(delta, LONGEST_FRAME_SECONDS)
    camera.quaternion.setFromEuler(look.current)

    // Time may have moved the body beside the camera. Go along with it.
    const companion = beside.current.id && bodiesOnScreen.get(beside.current.id)
    if (companion) {
      const distance = camera.position.distanceTo(beside.current.position)
      const share = carriedShare(distance, reachOf(companion, home.current))
      companion.place.getWorldPosition(step).sub(beside.current.position)
      camera.position.addScaledVector(step, share)
    }
    findNearest(camera.position, nearest)

    pilotPush(wanted)
    wanted.z += wheel.current
    wheel.current *= Math.exp(-WHEEL_FADE * seconds)
    push.current.lerp(wanted, 1 - Math.exp(-RESPONSE * seconds))
    if (push.current.length() < STILL && wanted.length() < STILL) {
      push.current.set(0, 0, 0)
      wheel.current = 0
      ship.kmPerSecond = 0
    } else {
      // The camera looks along its own -z.
      step.set(push.current.x, push.current.y, -push.current.z).applyQuaternion(camera.quaternion)
      step.multiplyScalar(cruiseSpeed(nearest.distance))
      if (trueScale) {
        // Nothing is faster than light, and while time stands still, light does not move.
        const reach = playing ? lightReach(daysPerSecond) : 0
        step.clampLength(0, reach)
        ship.kmPerSecond = reach === 0 ? 0 : (step.length() / reach) * LIGHT_KM_PER_SECOND
      }
      camera.position.addScaledVector(step, seconds)
      // While paused, a frame is drawn only when something asks for it.
      invalidate()
    }

    findNearest(camera.position, nearest)
    if (nearest.id) keepOutside(camera.position, nearest.position, flightLimit(nearest.radius))
    camera.position.clampLength(0, maxDistance())

    const planet = neighbourhoodOf(camera.position, home.current)
    // Having left, coming back is like coming to any other planet.
    if (planet?.id !== home.current.id) home.current.id = null
    // Right beside a moon, go along with the moon.
    const besideMoon =
      planet && planetIdOf(nearest.id) === planet.id && nearest.distance < nearest.radius * MOON_REACH
    const next = besideMoon ? bodiesOnScreen.get(nearest.id!)! : planet
    beside.current.id = next?.id ?? null
    next?.place.getWorldPosition(beside.current.position)
    useOrbital.getState().setNear(planet?.id ?? null)
  }, FRAME_ORDER.camera)

  return null
}

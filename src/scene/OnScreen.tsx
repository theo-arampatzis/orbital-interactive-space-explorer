import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3, type PerspectiveCamera } from 'three'
import { BODIES, findBody, planetIdOf, type Place, type PlaceId } from '../data/bodies'
import { SMALL_WORLDS } from '../data/smallWorlds'
import { SPACECRAFT } from '../data/spacecraft'
import { chooseLabels, fadeLabel, type LabelBox } from '../lib/labels'
import { useOrbital } from '../store'
import { bodiesOnScreen, labelsOnScreen, type BodyOnScreen } from './bodiesOnScreen'

/** The Sun and planets are never drawn smaller than this, or from afar they would vanish. */
const SMALLEST_RADIUS_PX = 4
/** Asteroids and spacecraft are a bit smaller, so that they do not look like planets. */
const SMALLEST_SMALL_RADIUS_PX = 3
/** At true scale they are only dots, so that they do not look like planets. */
const SMALLEST_DOT_PX = 2
const SMALLEST_SMALL_DOT_PX = 1.4
const LABEL_GAP_PX = 5
/** After a pause in drawing the first frame would seem very long, and end the fade of a name at once. */
const LONGEST_FRAME_SECONDS = 0.1
/** The selection ring is this much wider than what it goes around. */
export const RING_SIZE = 1.2

/**
 * When two names meet, the first in this list keeps its own. The Earth is what people look for,
 * the Sun is clear without a name, and between the rest the larger body wins. Spacecraft come last.
 */
const importance = (place: Place) =>
  place.id === 'earth' ? Infinity : place.id === 'sun' ? -1 : 'diameterKm' in place ? place.diameterKm : 0
const BY_IMPORTANCE = [...BODIES, ...SMALL_WORLDS, ...SPACECRAFT].sort((a, b) => importance(b) - importance(a)).map((body) => body.id)

const point = new Vector3()
// Filled again in each frame. Going through a Map directly would make new objects every time.
const bodies: BodyOnScreen[] = []
const labels: LabelBox[] = []
const addBody = (body: BodyOnScreen) => bodies.push(body)

function project(body: BodyOnScreen, camera: PerspectiveCamera, width: number, height: number) {
  body.place.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse)
  body.depth = -point.z
  // Pixels for one unit of length at that distance.
  const pixels = (camera.projectionMatrix.elements[5] * height) / 2 / body.depth
  body.pixels = pixels
  point.applyMatrix4(camera.projectionMatrix)
  body.x = ((point.x + 1) / 2) * width
  body.y = ((1 - point.y) / 2) * height
}

/** True when the middle of a body is behind another one. */
function isCovered(body: BodyOnScreen): boolean {
  for (let i = 0; i < bodies.length; i++) {
    const other = bodies[i]
    if (other === body || other.depth <= 0 || other.depth >= body.depth) continue
    const reach = other.radius * other.shape.scale.x * other.pixels
    if ((other.x - body.x) ** 2 + (other.y - body.y) ** 2 < reach ** 2) return true
  }
  return false
}

function addLabel(id: PlaceId, width: number, height: number, selected: boolean) {
  const label = labelsOnScreen.get(id)
  if (!label) return
  const body = bodiesOnScreen.get(id)
  label.wanted = false
  if (body && body.depth > 0) {
    // A name that is not on the page yet, or not in its own font, has another width.
    if (label.width === 0) {
      label.width = label.element.offsetWidth
      label.height = label.element.offsetHeight
    }
    const edge = selected ? body.outerRadius * RING_SIZE : body.radius
    const reach = edge * body.shape.scale.x * body.pixels + LABEL_GAP_PX
    label.above = body.y - reach
    label.below = body.y + reach + label.height
    // Near the side of the screen, slide the name in so it can be read in full.
    const half = label.width / 2 + 4
    label.x = Math.min(Math.max(body.x, half), width - half)
    const inPicture = body.x > 0 && body.x < width && body.y > 0 && body.y < height
    label.wanted = inPicture && (selected || !isCovered(body))
  }
  labels.push(label)
}

/**
 * Draws nothing. Once everything has moved, it works out where each body is on the screen. It
 * keeps far planets large enough to see, and puts the names in place without overlaps.
 */
export function OnScreen() {
  const invalidate = useThree((state) => state.invalidate)
  const setLoaded = useOrbital((state) => state.setLoaded)

  // This component appears together with the bodies, when their maps have loaded.
  useEffect(() => setLoaded(), [setLoaded])

  useEffect(() => {
    document.fonts.ready.then(() => {
      for (const label of labelsOnScreen.values()) label.width = 0
      invalidate()
    })
  }, [invalidate])

  useFrame(({ camera, size: { width, height } }, delta) => {
    const state = useOrbital.getState()
    const { hoveredId, eclipse, trueScale } = state
    // On a trip, the name of where it goes matters most.
    const selectedId = state.selectedId ?? state.tripTo
    camera.updateMatrixWorld()

    bodies.length = 0
    bodiesOnScreen.forEach(addBody)
    for (const body of bodies) {
      project(body, camera as PerspectiveCamera, width, height)
      if (body.depth <= 0) continue
      const isMoon = planetIdOf(body.id) !== body.id
      // On the map moons keep their size, or they would run into their planet.
      if (isMoon && !trueScale) continue
      const isSmall = isMoon || !findBody(body.id)
      const smallest = trueScale
        ? isSmall ? SMALLEST_SMALL_DOT_PX : SMALLEST_DOT_PX
        : isSmall ? SMALLEST_SMALL_RADIUS_PX : SMALLEST_RADIUS_PX
      body.shape.scale.setScalar(Math.max(1, smallest / (body.radius * body.pixels)))
    }

    labels.length = 0
    if (selectedId) addLabel(selectedId, width, height, eclipse === null)
    if (hoveredId && hoveredId !== selectedId) addLabel(hoveredId, width, height, false)
    for (const id of BY_IMPORTANCE) {
      if (id !== selectedId && id !== hoveredId) addLabel(id, width, height, false)
    }
    chooseLabels(labels)

    let fading = false
    for (const label of labelsOnScreen.values()) {
      const { style, dataset } = label.element
      dataset.shown = String(label.shown)
      const fades = fadeLabel(label, Math.min(delta, LONGEST_FRAME_SECONDS))
      if (fades) fading = true
      // Also while it fades out. Otherwise the name of a moon that goes behind its planet would stop
      // for a moment, and then jump to where the moon comes out again.
      if (label.shown || fades) {
        style.transform = `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(-50%, -100%)`
      }
    }
    if (fading) invalidate()
  })

  return null
}

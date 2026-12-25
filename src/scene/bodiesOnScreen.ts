import type { Object3D } from 'three'
import type { PlaceId } from '../data/bodies'
import type { LabelBox } from '../lib/labels'

/** What OnScreen needs to know about each body. Bodies and names add themselves to it. */
export interface BodyOnScreen {
  id: PlaceId
  /** The group that moves with the body. */
  place: Object3D
  /** The group inside it that can be enlarged, so that the body stays visible from afar. */
  shape: Object3D
  radius: number
  /** Radius with the rings, if there are any. */
  outerRadius: number
  /** Where it is on the screen, in pixels, and how far from the camera. */
  x: number
  y: number
  depth: number
  pixels: number
}

export const bodiesOnScreen = new Map<PlaceId, BodyOnScreen>()
export const labelsOnScreen = new Map<PlaceId, LabelBox & { element: HTMLElement }>()

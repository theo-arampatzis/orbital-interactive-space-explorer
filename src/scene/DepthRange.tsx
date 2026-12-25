import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'
import { findNearest, type Nearest } from './nearestBody'

/** The nearest and farthest that the camera draws on the map. */
export const MAP_RANGE = { near: 0.02, far: 1500 }
/** Farther than anyone can go at true scale, in km. */
const FAR_KM = 1e12

const nearest: Nearest = { id: null, position: new Vector3(), radius: 0, distance: 0 }

/**
 * Draws nothing. The graphics card can tell what is in front of what only if the nearest thing it
 * draws is not much too near. At true scale one fixed setting cannot do for both a moon below you
 * and Neptune far away. So this sets it again in each frame, to a part of the way to the ground.
 * Spacecraft are so small that they would spoil it for the planet behind them, so they are left out
 * here, and CraftModel.tsx takes care of them.
 */
export function DepthRange() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const trueScale = useOrbital((state) => state.trueScale)

  useEffect(() => {
    if (trueScale) return
    Object.assign(camera, MAP_RANGE)
    camera.updateProjectionMatrix()
  }, [camera, trueScale])

  useFrame(() => {
    if (!trueScale) return
    const { distance } = findNearest(camera.position, nearest, false)
    camera.near = Number.isFinite(distance) ? Math.max(distance * 0.3, 0.01) : 1
    camera.far = FAR_KM
    camera.updateProjectionMatrix()
  }, FRAME_ORDER.depth)

  return null
}

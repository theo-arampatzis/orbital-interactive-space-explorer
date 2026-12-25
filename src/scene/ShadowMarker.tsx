import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { clock } from '../lib/clock'
import { shadowSpot, skyAt } from '../lib/eclipses'
import { useOrbital } from '../store'
import { circlePoints } from './circle'
import { FRAME_ORDER } from './frameOrder'

const RING = circlePoints(1, 48)

/**
 * A ring around the middle of the Moon's shadow. The full shadow is only some 100 to 250 km
 * wide, a dot on a globe, so without a ring it is easy to miss.
 */
export function ShadowMarker({ radius }: { radius: number }) {
  const watching = useOrbital((state) => state.eclipse?.kind === 'solar')
  const group = useRef<Group>(null)

  useFrame(() => {
    if (!group.current) return
    const spot = shadowSpot(skyAt(clock.days))
    group.current.visible = spot !== null
    if (!spot) return
    group.current.position.copy(spot).setLength(radius * 1.004)
    // Lay it flat on the ground: the ring is drawn facing +z, and +z looks away from the middle.
    group.current.lookAt(group.current.getWorldPosition(spot).add(group.current.position))
  }, FRAME_ORDER.bodies)

  if (!watching) return null
  return (
    <group ref={group}>
      <Line points={RING} scale={radius * 0.07} color="#ffc46b" lineWidth={1.8} raycast={() => null} />
    </group>
  )
}

import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import type { Axis } from '../data/bodies'
import { meridianAngle } from '../lib/axis'
import { spinTime, steadyDays } from '../lib/clock'
import { FRAME_ORDER } from './frameOrder'

/** Turns whatever it wraps around its own axis. The axis itself is tilted by the parent. */
export function Spin({ axis, children }: { axis: Axis; children: ReactNode }) {
  const group = useRef<Group>(null)

  useFrame(() => {
    if (group.current) group.current.rotation.y = meridianAngle(axis, steadyDays(spinTime.days))
  }, FRAME_ORDER.bodies)

  return <group ref={group}>{children}</group>
}

import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { clock } from '../lib/clock'
import { FRAME_ORDER } from './frameOrder'

/**
 * Turns whatever it wraps around its own axis. The minus sign of a backwards
 * rotation is dropped, because the axial tilt has already turned that planet over.
 */
export function Spin({ periodHours, children }: { periodHours: number; children: ReactNode }) {
  const group = useRef<Group>(null)

  useFrame(() => {
    const turns = (clock.spinDays * 24) / Math.abs(periodHours)
    if (group.current) group.current.rotation.y = (turns % 1) * Math.PI * 2
  }, FRAME_ORDER.bodies)

  return <group ref={group}>{children}</group>
}

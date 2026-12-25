import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { onClockJump } from '../lib/clock'
import { useOrbital } from '../store'

/**
 * Draws nothing. While time is paused the scene stands still, so no frames are drawn, which
 * saves battery. This asks for a new one when the date jumps or something is selected. Moving
 * the camera asks for its own.
 */
export function Redraw() {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const stops = [onClockJump(() => invalidate()), useOrbital.subscribe(() => invalidate())]
    return () => stops.forEach((stop) => stop())
  }, [invalidate])
  return null
}

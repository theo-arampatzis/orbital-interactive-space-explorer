import { useFrame } from '@react-three/fiber'
import { advanceClock } from '../lib/clock'
import { useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'

/** Draws nothing. It moves the simulated time on before each frame is drawn. */
export function Clock() {
  useFrame((_, delta) => {
    const { playing, daysPerSecond } = useOrbital.getState()
    advanceClock(delta, playing ? daysPerSecond : 0)
  }, FRAME_ORDER.clock)

  return null
}

import { useFrame } from '@react-three/fiber'
import { advanceClock } from '../lib/clock'
import { useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'

/** Draws nothing. It moves the simulated time on before each frame is drawn. */
export function Clock() {
  useFrame(({ invalidate }, delta) => {
    const { playing, daysPerSecond } = useOrbital.getState()
    // While paused, frames are drawn only on request. Moons and spins may still have to come to rest.
    if (advanceClock(delta, playing ? daysPerSecond : 0)) invalidate()
  }, FRAME_ORDER.clock)

  return null
}

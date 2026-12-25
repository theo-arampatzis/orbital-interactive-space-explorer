import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import type { Planet } from '../data/bodies'
import { clock } from '../lib/clock'
import { orbitOutline } from '../lib/orbit'
import { compress } from '../lib/scale'
import { useOrbital } from '../store'

/** Orbits slowly change shape and turn, by less than the line is wide in this time. */
const REDRAW_DAYS = 3650

/** The oval a planet follows. The Sun is not at its middle, but a little to one side. */
export function OrbitPath({ planet }: { planet: Planet }) {
  const selected = useOrbital((state) => state.selectedId === planet.id)
  const hidden = useOrbital((state) => state.eclipse !== null && planet.id !== 'earth')
  const [drawnFor, setDrawnFor] = useState(clock.days)
  const points = useMemo(
    () => orbitOutline(planet.orbit, drawnFor, 256).map(compress),
    [planet, drawnFor],
  )

  useFrame(() => {
    if (Math.abs(clock.days - drawnFor) > REDRAW_DAYS) setDrawnFor(clock.days)
  })

  return (
    <Line
      points={points}
      visible={!hidden}
      color={planet.color}
      lineWidth={selected ? 1.6 : 1}
      transparent
      opacity={selected ? 0.9 : 0.38}
      // Orbit lines are only for looking at, so clicks pass through them.
      raycast={() => null}
    />
  )
}

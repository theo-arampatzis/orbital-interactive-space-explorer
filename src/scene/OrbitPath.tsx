import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { Vector3 } from 'three'
import type { Planet } from '../data/bodies'
import { clock } from '../lib/clock'
import { orbitOutline, orbitOutlineFrom } from '../lib/orbit'
import { compress, isTrueScale } from '../lib/scale'
import { useOrbital } from '../store'

/** Orbits slowly change shape and turn, by less than the line is wide in this time. */
const REDRAW_DAYS = 3650
/** At true scale the line is finest at the planet, so it is drawn again this often per orbit. */
const REDRAWS_PER_ORBIT = 300

function outline(planet: Planet, days: number) {
  if (!isTrueScale()) {
    return { origin: new Vector3(), points: orbitOutline(planet.orbit, days, 256).map(compress) }
  }
  const { origin, points } = orbitOutlineFrom(planet.orbit, days, 160)
  // At true scale `compress` only turns au into km.
  return { origin: compress(origin), points: points.map(compress) }
}

/** The oval a planet follows. The Sun is not at its middle, but a little to one side. */
export function OrbitPath({ planet }: { planet: Planet }) {
  const selected = useOrbital((state) => state.selectedId === planet.id)
  const hidden = useOrbital((state) => state.eclipse !== null && planet.id !== 'earth')
  const [drawnFor, setDrawnFor] = useState(clock.days)
  const { origin, points } = useMemo(() => outline(planet, drawnFor), [planet, drawnFor])
  const redrawDays = isTrueScale() ? planet.orbitalPeriodDays / REDRAWS_PER_ORBIT : REDRAW_DAYS

  useFrame(() => {
    if (Math.abs(clock.days - drawnFor) > redrawDays) setDrawnFor(clock.days)
  })

  return (
    <Line
      points={points}
      position={origin}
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

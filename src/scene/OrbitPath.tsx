import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { Vector3 } from 'three'
import type { OrbitElements, PlaceId } from '../data/bodies'
import { findSmallWorld } from '../data/smallWorlds'
import { clock } from '../lib/clock'
import { orbitOutline, orbitOutlineFrom } from '../lib/orbit'
import { compress, isTrueScale } from '../lib/scale'
import { useOrbital } from '../store'

/** Orbits slowly change shape and turn. In this time a planet's moves by less than the line is wide. */
const REDRAW_DAYS = 3650
/** The planets pull asteroids off their ovals much faster. */
const REDRAW_SMALL_DAYS = 60
/** At true scale the line is finest at the planet, so it is drawn again this often per orbit. */
const REDRAWS_PER_ORBIT = 300

interface Props {
  body: { id: PlaceId; color: string; orbitalPeriodDays: number }
  orbitOn: (days: number) => OrbitElements
  hidden?: boolean
}

function outline(orbit: OrbitElements, days: number) {
  if (!isTrueScale()) {
    return { origin: new Vector3(), points: orbitOutline(orbit, days, 256).map(compress) }
  }
  const { origin, points } = orbitOutlineFrom(orbit, days, 160)
  // At true scale `compress` only turns au into km.
  return { origin: compress(origin), points: points.map(compress) }
}

/** The oval that a planet or asteroid follows. The Sun is not at its middle, but a little to one side. */
export function OrbitPath({ body, orbitOn, hidden = false }: Props) {
  const selected = useOrbital((state) => state.selectedId === body.id)
  const [drawnFor, setDrawnFor] = useState(clock.days)
  const orbit = orbitOn(drawnFor)
  const { origin, points } = useMemo(() => outline(orbit, drawnFor), [orbit, drawnFor])
  const redrawDays = isTrueScale() ? body.orbitalPeriodDays / REDRAWS_PER_ORBIT : findSmallWorld(body.id) ? REDRAW_SMALL_DAYS : REDRAW_DAYS

  useFrame(() => {
    // An asteroid can also change to another oval, on a day of its own.
    if (Math.abs(clock.days - drawnFor) > redrawDays || orbitOn(clock.days) !== orbit) setDrawnFor(clock.days)
  })

  return (
    <Line
      points={points}
      position={origin}
      visible={!hidden}
      color={body.color}
      lineWidth={selected ? 1.6 : 1}
      transparent
      opacity={selected ? 0.9 : 0.38}
      // Orbit lines are only for looking at, so clicks pass through them.
      raycast={() => null}
    />
  )
}

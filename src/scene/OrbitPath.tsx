import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import type { Planet } from '../data/bodies'
import { sceneDistance } from '../lib/scale'
import { useOrbital } from '../store'
import { circlePoints } from './circle'

/** Orbits are drawn as circles for now. Real ones are slightly oval. */
export function OrbitPath({ planet }: { planet: Planet }) {
  const selected = useOrbital((state) => state.selectedId === planet.id)
  const points = useMemo(() => circlePoints(sceneDistance(planet.distanceAu), 256), [planet])

  return (
    <Line
      points={points}
      rotation-x={-Math.PI / 2}
      color={planet.color}
      lineWidth={selected ? 1.6 : 1}
      transparent
      opacity={selected ? 0.9 : 0.38}
      // Orbit lines are only for looking at, so clicks pass through them.
      raycast={() => null}
    />
  )
}

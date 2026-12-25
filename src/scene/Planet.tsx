import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import type { Planet as PlanetData } from '../data/bodies'
import { planetPosition, sceneRadius } from '../lib/scale'
import { PlanetRing } from './PlanetRing'
import { SelectableBody } from './SelectableBody'

/** One component draws all eight planets. Only the data differs. */
export function Planet({ planet }: { planet: PlanetData }) {
  const map = useTexture(planet.texture)
  const position = useMemo(() => planetPosition(planet), [planet])
  const radius = sceneRadius(planet.diameterKm)
  const tilt = (planet.axialTiltDeg * Math.PI) / 180

  // Ring sizes are kept in true proportion to their own planet.
  const ringScale = radius / (planet.diameterKm / 2)
  const ring = planet.ring && {
    texture: planet.ring.texture,
    inner: planet.ring.innerRadiusKm * ringScale,
    outer: planet.ring.outerRadiusKm * ringScale,
  }

  return (
    <group position={position}>
      <SelectableBody
        id={planet.id}
        name={planet.name}
        color={planet.color}
        radius={radius}
        outerRadius={ring?.outer}
      >
        <group rotation-z={tilt}>
          <mesh>
            <sphereGeometry args={[radius, 64, 32]} />
            <meshStandardMaterial map={map} roughness={1} />
          </mesh>
          {ring && <PlanetRing {...ring} />}
        </group>
      </SelectableBody>
    </group>
  )
}

import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import { DoubleSide, RingGeometry } from 'three'

interface Props {
  texture: string
  inner: number
  outer: number
}

/**
 * The ring picture is a thin strip: left is the inner edge, right the outer.
 * Three.js would lay it flat across the disc, so each point is told instead to
 * read the strip at its own distance from the planet.
 */
function createRingGeometry(inner: number, outer: number): RingGeometry {
  const geometry = new RingGeometry(inner, outer, 128)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const distance = Math.hypot(position.getX(i), position.getY(i))
    uv.setXY(i, (distance - inner) / (outer - inner), 0.5)
  }
  return geometry
}

export function PlanetRing({ texture, inner, outer }: Props) {
  const map = useTexture(texture)
  const geometry = useMemo(() => createRingGeometry(inner, outer), [inner, outer])

  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2}>
      {/* A see-through, two-sided material is normally drawn twice, and prepared again each time.
          A flat ring looks the same drawn once. */}
      <meshBasicMaterial map={map} side={DoubleSide} transparent depthWrite={false} forceSinglePass />
    </mesh>
  )
}

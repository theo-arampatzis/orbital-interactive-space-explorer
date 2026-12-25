import { OrthographicCamera, useTexture } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Suspense } from 'react'
import { MathUtils } from 'three'
import type { Moon, Planet, Star } from '../data/bodies'
import { PlanetRing } from './PlanetRing'

type AnyBody = Star | Planet | Moon

const ringOf = (body: AnyBody) => ('ring' in body ? body.ring : undefined)
/** Half of the space a body needs from left to right, in km. */
const reachOf = (body: AnyBody) => ringOf(body)?.outerRadiusKm ?? body.diameterKm / 2

function Ball({ body, x, size }: { body: AnyBody; x: number; size: number }) {
  const map = useTexture(body.texture)
  const ring = ringOf(body)
  const tilt = 'axialTiltDeg' in body ? MathUtils.degToRad(body.axialTiltDeg) : 0

  return (
    // Leaning a little towards the viewer shows the rings from above.
    <group position-x={x} rotation-x={0.3}>
      <group rotation-z={-tilt} scale={size}>
        <mesh rotation-y={-Math.PI / 2}>
          <sphereGeometry args={[body.diameterKm / 2, 64, 32]} />
          {body.id === 'sun' ? (
            <meshBasicMaterial map={map} />
          ) : (
            <meshStandardMaterial map={map} roughness={1} />
          )}
        </mesh>
        {ring && (
          <PlanetRing texture={ring.texture} inner={ring.innerRadiusKm} outer={ring.outerRadiusKm} />
        )}
      </group>
    </group>
  )
}

function Pair({ bodies: [left, right] }: { bodies: [AnyBody, AnyBody] }) {
  const { width, height } = useThree((state) => state.size)
  // One scale for both, in pixels per km, as large as still fits.
  const reach = [reachOf(left), reachOf(right)]
  const gap = Math.max(...reach) * 0.15
  const wide = 2 * (reach[0] + reach[1]) + gap
  const scale = 0.92 * Math.min(width / wide, height / Math.max(left.diameterKm, right.diameterKm))

  return (
    <>
      <Ball body={left} size={scale} x={(reach[0] - wide / 2) * scale} />
      <Ball body={right} size={scale} x={(wide / 2 - reach[1]) * scale} />
    </>
  )
}

/**
 * Two bodies at one true scale, unlike the main view. The camera has no perspective
 * (orthographic), so neither looks bigger for being nearer.
 */
export function ComparisonView({ bodies }: { bodies: [AnyBody, AnyBody] }) {
  return (
    // demand: nothing moves here, so it draws only when something changes.
    <Canvas flat frameloop="demand">
      <OrthographicCamera makeDefault position={[0, 0, 2000]} near={1} far={4000} />
      <ambientLight intensity={0.5} />
      <directionalLight intensity={3} position={[-2, 1.2, 2.5]} />
      <Suspense fallback={null}>
        <Pair bodies={bodies} />
      </Suspense>
    </Canvas>
  )
}

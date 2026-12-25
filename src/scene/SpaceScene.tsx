import { Stars } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { PLANETS } from '../data/bodies'
import { CameraRig } from './CameraRig'
import { Clock } from './Clock'
import { EclipseShade } from './eclipseShade'
import { OrbitPath } from './OrbitPath'
import { Planet } from './Planet'
import { Sun } from './Sun'

/** The 3D viewport. Everything inside Canvas is Three.js, written as React. */
export function SpaceScene() {
  return (
    // flat turns off film-style colour grading, so the maps keep their own colours.
    <Canvas flat camera={{ fov: 45, near: 0.02, far: 1500, position: [-37, 63, 102] }}>
      <color attach="background" args={['#05070a']} />
      {/* A little light everywhere, so night sides are dark but not lost. */}
      <ambientLight intensity={0.35} />
      <Stars radius={400} depth={120} count={3500} factor={11} saturation={0} fade speed={0} />
      <Clock />
      <EclipseShade />
      <CameraRig />

      {PLANETS.map((planet) => (
        <OrbitPath key={planet.id} planet={planet} />
      ))}

      {/* Shows the bodies once their surface maps have finished loading. */}
      <Suspense fallback={null}>
        <Sun />
        {PLANETS.map((planet) => (
          <Planet key={planet.id} planet={planet} />
        ))}
      </Suspense>
    </Canvas>
  )
}

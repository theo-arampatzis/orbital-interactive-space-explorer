import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { moonsOf, type Planet as PlanetData } from '../data/bodies'
import { axisTilt } from '../lib/axis'
import { clock } from '../lib/clock'
import { planetPosition, planetScale, sceneRadius } from '../lib/scale'
import { useOrbital } from '../store'
import { Atmosphere } from './Atmosphere'
import { earthShade } from './eclipseShade'
import { FRAME_ORDER } from './frameOrder'
import { Moon } from './Moon'
import { PlanetRing } from './PlanetRing'
import { SelectableBody } from './SelectableBody'
import { ShadowMarker } from './ShadowMarker'
import { Spin } from './Spin'

/** One component draws all eight planets, each with its moons. Only the data differs. */
export function Planet({ planet }: { planet: PlanetData }) {
  const map = useTexture(planet.texture)
  const group = useRef<Group>(null)
  const radius = sceneRadius(planet.diameterKm)
  const tilt = useMemo(() => axisTilt(planet.axis), [planet])

  // This map squeezes distances, so close to an eclipse Jupiter would loom beside the Earth.
  const hidden = useOrbital((state) => state.eclipse !== null && planet.id !== 'earth')

  // Ring sizes are kept in true proportion to their own planet.
  const ringScale = planetScale(planet)
  const ring = planet.ring && {
    texture: planet.ring.texture,
    inner: planet.ring.innerRadiusKm * ringScale,
    outer: planet.ring.outerRadiusKm * ringScale,
  }

  useFrame(() => {
    if (group.current) planetPosition(planet, clock.days, group.current.position)
  }, FRAME_ORDER.bodies)

  return (
    <group ref={group} visible={!hidden}>
      <SelectableBody
        id={planet.id}
        color={planet.color}
        radius={radius}
        outerRadius={ring?.outer}
        hidden={hidden}
      >
        {/* The tilt is outside the spin, so the axis keeps its direction all year. */}
        <group quaternion={tilt}>
          <Spin axis={planet.axis}>
            <mesh>
              <sphereGeometry args={[radius, 128, 64]} />
              <meshStandardMaterial map={map} roughness={1} {...(planet.id === 'earth' && earthShade)} />
            </mesh>
          </Spin>
          {ring && <PlanetRing {...ring} />}
        </group>
        {planet.air && <Atmosphere radius={radius} {...planet.air} />}
      </SelectableBody>
      {planet.id === 'earth' && <ShadowMarker radius={radius} />}
      {moonsOf(planet.id).map((moon) => (
        <Moon key={moon.id} moon={moon} />
      ))}
    </group>
  )
}

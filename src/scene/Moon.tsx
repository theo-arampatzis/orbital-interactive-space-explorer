import { Line, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Matrix4, Vector3, type Group } from 'three'
import type { Moon as MoonData } from '../data/bodies'
import { bodyRadius, moonDays, moonOffset, moonOrbitUp } from '../lib/scale'
import { openPlanetId, useOrbital } from '../store'
import { circlePoints } from './circle'
import { FRAME_ORDER } from './frameOrder'
import { moonShade } from './eclipseShade'
import { SelectableBody } from './SelectableBody'

const ORBIT = circlePoints(1, 360)
/** Moons are small on the screen, so a click this many radii away still counts. */
const CLICK_REACH = 2.5

const turn = new Matrix4()
const x = new Vector3()
const y = new Vector3()
const z = new Vector3()
const up = new Vector3()

/**
 * A moon and the line it follows. It sits inside its planet's group, so it is carried around
 * the Sun, and only has to know its place next to the planet.
 */
export function Moon({ moon }: { moon: MoonData }) {
  const map = useTexture(moon.texture)
  const place = useRef<Group>(null)
  const body = useRef<Group>(null)
  const orbit = useRef<Group>(null)
  // Orbit lines only close up. From afar they would cover the planet.
  const near = useOrbital((state) => openPlanetId(state) === moon.planetId)
  const selected = useOrbital((state) => state.selectedId === moon.id)
  // See Planet.tsx.
  const hidden = useOrbital((state) => state.eclipse !== null && moon.id !== 'moon')
  const radius = bodyRadius(moon)

  useFrame(() => {
    if (!place.current || !body.current) return
    const days = moonDays(moon.planetId)
    moonOffset(moon, days, place.current.position)

    moonOrbitUp(moon, days, up)

    // The moon turns once per orbit, so the middle of its map always faces the planet.
    x.copy(place.current.position).normalize().negate()
    z.crossVectors(x, up).normalize()
    y.crossVectors(z, x)
    body.current.quaternion.setFromRotationMatrix(turn.makeBasis(x, y, z))

    // Lay the circle, which is drawn facing +z, square to the direction of the orbit.
    // Its size is the distance now, so that it goes through the moon.
    orbit.current?.scale.setScalar(place.current.position.length())
    orbit.current?.lookAt(orbit.current.getWorldPosition(z).add(up))
  }, FRAME_ORDER.bodies)

  return (
    <>
      <group ref={place}>
        <SelectableBody id={moon.id} color={moon.color} radius={radius} hidden={hidden}>
          <group ref={body}>
            <mesh>
              <sphereGeometry args={[radius, 48, 24]} />
              <meshStandardMaterial map={map} roughness={1} {...(moon.id === 'moon' && moonShade)} />
            </mesh>
          </group>
          <mesh visible={false}>
            <sphereGeometry args={[radius * CLICK_REACH, 12, 8]} />
          </mesh>
        </SelectableBody>
      </group>
      {near && (
        <group ref={orbit}>
          <Line
            points={ORBIT}
            color={moon.color}
            lineWidth={1}
            transparent
            opacity={selected ? 0.8 : 0.35}
            raycast={() => null}
          />
        </group>
      )}
    </>
  )
}

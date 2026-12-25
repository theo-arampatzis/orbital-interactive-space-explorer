import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Quaternion, type Group } from 'three'
import type { Axis } from '../data/bodies'
import type { SmallWorld as SmallWorldData } from '../data/smallWorlds'
import { axisTilt } from '../lib/axis'
import { ovalOf } from '../lib/ovals'
import { bodyRadius, isTrueScale, shownPosition } from '../lib/scale'
import { showsSmallWorld, useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'
import { OrbitPath } from './OrbitPath'
import { rockGeometry } from './rock'
import { SelectableBody } from './SelectableBody'
import { Spin } from './Spin'

const UPRIGHT = new Quaternion()
/** At true scale the line is a little off by the time it is drawn again. Next to these it would show. */
const TOO_SMALL_FOR_A_LINE_KM = 300

function Surface({ world }: { world: SmallWorldData }) {
  const map = useTexture(world.texture!)
  return <meshStandardMaterial map={map} roughness={1} />
}

/** An asteroid or dwarf planet, with its orbit. */
function SmallWorld({ world }: { world: SmallWorldData }) {
  const place = useRef<Group>(null)
  const selected = useOrbital((state) => state.selectedId === world.id)
  const radius = bodyRadius(world)
  const rock = useMemo(() => rockGeometry(world), [world])
  const tilt = useMemo(() => (world.axis ? axisTilt(world.axis) : UPRIGHT), [world])
  const axis: Axis = world.axis ?? {
    poleRaDeg: 0,
    poleDecDeg: 0,
    meridianDeg: 0,
    meridianDegPerDay: (360 * 24) / world.rotationPeriodHours,
  }

  useFrame(() => {
    if (place.current) shownPosition(world.id, place.current.position)
  }, FRAME_ORDER.bodies)

  return (
    <>
      <group ref={place}>
        <SelectableBody id={world.id} color={world.color} radius={radius}>
          <group quaternion={tilt}>
            <Spin axis={axis}>
              <mesh geometry={rock} scale={radius}>
                {world.texture ? (
                  <Surface world={world} />
                ) : (
                  <meshStandardMaterial color={world.color} roughness={1} />
                )}
              </mesh>
            </Spin>
          </group>
          <mesh visible={false}>
            <sphereGeometry args={[radius * 2, 12, 8]} />
          </mesh>
        </SelectableBody>
      </group>
      <OrbitPath
        body={world}
        orbitOn={(days) => ovalOf(world, days)}
        hidden={selected && isTrueScale() && world.diameterKm < TOO_SMALL_FOR_A_LINE_KM}
      />
    </>
  )
}

/** Draws one only while it is on show, so its map is not even fetched before that. */
export function MaybeSmallWorld({ world }: { world: SmallWorldData }) {
  const shown = useOrbital(showsSmallWorld(world.id))
  return shown ? <SmallWorld world={world} /> : null
}

import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { SPACECRAFT, type Spacecraft as SpacecraftData } from '../data/spacecraft'
import { clock } from '../lib/clock'
import { pathOf } from '../lib/craftPath'
import { bodyRadius, craftShownPosition } from '../lib/scale'
import { phaseOf } from '../lib/tracks'
import { showsCraft, useOrbital } from '../store'
import { CraftModel } from './CraftModel'
import { FRAME_ORDER } from './frameOrder'
import { SelectableBody } from './SelectableBody'

function CraftPath({ craft }: { craft: SpacecraftData }) {
  const selected = useOrbital((state) => state.selectedId === craft.id)
  const closeUp = useOrbital((state) => state.selectedId === craft.id && !state.replay && !state.trueScale)
  const lines = useMemo(() => pathOf(craft, closeUp), [craft, closeUp])
  // Next to one path, the others are only in the way.
  const other = useOrbital((state) => state.selectedId !== null && state.selectedId !== craft.id)
  // At true scale the line is only exact enough to see it from afar.
  const tooClose = useOrbital((state) => state.trueScale && (state.selectedId ?? state.tripTo) !== null)
  return lines.map((points, i) => (
    <Line
      key={i}
      points={points}
      visible={!tooClose}
      color={craft.color}
      lineWidth={selected ? 1.8 : 1.1}
      transparent
      opacity={selected ? 0.9 : other ? 0.12 : 0.5}
      raycast={() => null}
    />
  ))
}

function Spacecraft({ craft }: { craft: SpacecraftData }) {
  const place = useRef<Group>(null)
  const [flying, setFlying] = useState(() => phaseOf(craft, clock.days) === 'flying')
  const radius = bodyRadius(craft)

  useFrame(() => {
    const flies = phaseOf(craft, clock.days) === 'flying'
    if (flies !== flying) setFlying(flies)
    if (flies && place.current) craftShownPosition(craft, clock.days, place.current.position)
  }, FRAME_ORDER.bodies)

  return (
    <>
      <group ref={place} visible={flying}>
        <SelectableBody id={craft.id} color={craft.color} radius={radius} hidden={!flying}>
          <CraftModel look={craft.look} radius={radius} />
          <mesh visible={false}>
            <sphereGeometry args={[radius * 1.6, 12, 8]} />
          </mesh>
        </SelectableBody>
      </group>
      <CraftPath craft={craft} />
    </>
  )
}

/** All spacecraft and their paths, while they are on show. */
export function AllSpacecraft() {
  const shown = useOrbital(showsCraft)
  if (!shown) return null
  return SPACECRAFT.map((craft) => <Spacecraft key={craft.id} craft={craft} />)
}

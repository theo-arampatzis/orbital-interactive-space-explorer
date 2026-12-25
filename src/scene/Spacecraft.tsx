import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { Vector3, type Group } from 'three'
import { findBody, type Planet } from '../data/bodies'
import { SPACECRAFT, type Spacecraft as SpacecraftData } from '../data/spacecraft'
import { clock } from '../lib/clock'
import { bodyRadius, craftPlainPosition, craftPosition, planetPosition } from '../lib/scale'
import { momentDays, phaseOf, trackDays } from '../lib/tracks'
import { showsCraft, useOrbital } from '../store'
import { CraftModel } from './CraftModel'
import { FRAME_ORDER } from './frameOrder'
import { SelectableBody } from './SelectableBody'

/** A stay near a planet that is longer than this is an orbit, and not a pass. */
const LONG_STAY_DAYS = 400
/** Between two saved moments the line has a point for every so many days, but not too few or too many. */
const DAYS_PER_POINT = 8
const FEWEST = 5
const MOST = 160

/**
 * The way of a craft from launch to end, as lines of points in the scene. Close up the line
 * leads around the enlarged planets, as the craft does. From afar it is the plain curve.
 */
function pathOf(craft: SpacecraftData, closeUp: boolean): Vector3[][] {
  const place = closeUp ? craftPosition : craftPlainPosition
  let line: Vector3[] = []
  const lines = [line]
  for (const { around, days } of trackDays(craft.id)) {
    const [first, last] = [days[0], days[days.length - 1]]
    const planet = findBody(around)
    const stays = planet && 'orbit' in planet && last - first > LONG_STAY_DAYS
    const arrival = stays && craft.timeline.find(({ date, at }) => at === around && momentDays(date) >= first)
    const end = arrival ? momentDays(arrival.date) : last
    for (let i = 1; i < days.length && days[i - 1] < end; i++) {
      const gap = Math.min(days[i], end) - days[i - 1]
      const steps = Math.min(MOST, Math.max(FEWEST, Math.ceil(gap / DAYS_PER_POINT)))
      for (let step = 0; step < steps; step++) {
        line.push(place(craft, days[i - 1] + (gap * step) / steps))
      }
    }
    if (!stays) continue
    // Hundreds of loops would be a tangle. It goes around the Sun with its planet, so show that.
    lines.push((line = []))
    for (let day = end; day < last; day += 30) line.push(planetPosition(planet as Planet, day))
  }
  return lines.filter((points) => points.length > 1)
}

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
    if (flies && place.current) craftPosition(craft, clock.days, place.current.position)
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

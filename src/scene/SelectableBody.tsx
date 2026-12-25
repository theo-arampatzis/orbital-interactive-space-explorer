import { Billboard, Line, useCursor } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import type { BodyId } from '../data/bodies'
import { useOrbital } from '../store'
import { bodiesOnScreen } from './bodiesOnScreen'
import { circlePoints } from './circle'
import { RING_SIZE } from './OnScreen'

interface Props {
  id: BodyId
  color: string
  radius: number
  /** Radius the selection ring and name must clear, such as Saturn's rings. */
  outerRadius?: number
  /** Not drawn now, so it cannot be clicked either. */
  hidden?: boolean
  /** The meshes that make up the body. */
  children: ReactNode
}

const RING = circlePoints(1, 96)
/** A press that moves further than this many pixels is a camera drag. */
export const CLICK_TOLERANCE_PX = 4

/** Makes whatever it wraps clickable, and adds the selection ring. */
export function SelectableBody({
  id,
  color,
  radius,
  outerRadius = radius,
  hidden = false,
  children,
}: Props) {
  const selected = useOrbital((state) => state.selectedId === id)
  const select = useOrbital((state) => state.select)
  // The ring would only be in the way of an eclipse.
  const watching = useOrbital((state) => state.eclipse !== null)
  const hovered = useOrbital((state) => state.hoveredId === id)
  const hover = useOrbital((state) => state.hover)
  const place = useRef<Group>(null)
  const shape = useRef<Group>(null)
  useCursor(hovered)

  // Lets OnScreen find this body, to place its name and keep it from getting too small.
  useEffect(() => {
    if (!place.current || !shape.current || hidden) return
    bodiesOnScreen.set(id, {
      id,
      place: place.current,
      shape: shape.current,
      radius,
      outerRadius,
      x: 0,
      y: 0,
      depth: 0,
      pixels: 0,
    })
    return () => {
      bodiesOnScreen.delete(id)
    }
  }, [id, radius, outerRadius, hidden])

  function handleClick(event: ThreeEvent<MouseEvent>) {
    // Without this, a planet behind this one would be selected too.
    event.stopPropagation()
    if (event.delta <= CLICK_TOLERANCE_PX) select(id)
  }

  function handleOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    hover(id)
  }

  function handleOut() {
    // The pointer may be on the next body already.
    if (useOrbital.getState().hoveredId === id) hover(null)
  }

  const handlers = hidden
    ? {}
    : { onClick: handleClick, onPointerOver: handleOver, onPointerOut: handleOut }

  return (
    <group ref={place}>
      <group ref={shape}>
        <group {...handlers}>{children}</group>
        {selected && !watching && (
          <Billboard>
            <Line points={RING} scale={outerRadius * RING_SIZE} color={color} lineWidth={1.5} />
          </Billboard>
        )}
      </group>
    </group>
  )
}

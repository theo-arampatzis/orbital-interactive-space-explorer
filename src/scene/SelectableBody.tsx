import { Billboard, Html, Line, useCursor } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useState, type ReactNode } from 'react'
import type { BodyId } from '../data/bodies'
import { useOrbital } from '../store'
import { circlePoints } from './circle'

interface Props {
  id: BodyId
  name: string
  color: string
  radius: number
  /** Radius the selection ring and label must clear, such as Saturn's rings. */
  outerRadius?: number
  /** The meshes that make up the body. */
  children: ReactNode
}

const RING = circlePoints(1, 96)
/** A press that moves further than this many pixels is a camera drag. */
const CLICK_TOLERANCE_PX = 4

/** Makes whatever it wraps clickable, and adds the name label and selection ring. */
export function SelectableBody({ id, name, color, radius, outerRadius = radius, children }: Props) {
  const selected = useOrbital((state) => state.selectedId === id)
  const select = useOrbital((state) => state.select)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  function handleClick(event: ThreeEvent<MouseEvent>) {
    // Without this, a planet behind this one would be selected too.
    event.stopPropagation()
    if (event.delta <= CLICK_TOLERANCE_PX) select(id)
  }

  function handleOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation()
    setHovered(true)
  }

  return (
    <group>
      <group onClick={handleClick} onPointerOver={handleOver} onPointerOut={() => setHovered(false)}>
        {children}
      </group>

      {selected && (
        <Billboard>
          <Line points={RING} scale={outerRadius * 1.2} color={color} lineWidth={1.5} />
        </Billboard>
      )}

      <Html
        position={[0, radius * 1.2, 0]}
        zIndexRange={[10, 0]}
        wrapperClass="body-label-anchor"
        pointerEvents="none"
      >
        <button
          type="button"
          className="body-label"
          data-active={hovered || selected}
          aria-pressed={selected}
          // The list of bodies has the same buttons in a sensible order, so
          // the Tab key visits those and skips these.
          tabIndex={-1}
          onClick={() => select(id)}
        >
          {name}
        </button>
      </Html>
    </group>
  )
}

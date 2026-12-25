import { invalidate } from '@react-three/fiber'
import { useEffect, useRef, type PointerEvent } from 'react'
import { pushStick } from '../lib/pilot'

/** How far the knob goes from the middle, in pixels. */
const REACH = 38

/** A round pad to fly with a thumb. The stylesheet shows it on devices with a touch screen. */
export function ThumbStick() {
  const knob = useRef<HTMLSpanElement>(null)

  function move(x: number, y: number) {
    // Moved directly and not through React, because it changes with every touch event.
    if (knob.current) knob.current.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`
    pushStick(x, -y)
    // While paused, a frame is drawn only when something asks for it.
    invalidate()
  }

  useEffect(() => () => pushStick(0, 0), [])

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) / REACH
    const y = (event.clientY - box.top - box.height / 2) / REACH
    const length = Math.max(1, Math.hypot(x, y))
    move(x / length, y / length)
  }

  function handleDown(event: PointerEvent<HTMLDivElement>) {
    // From now on the pad gets this finger's movements, even outside of it.
    event.currentTarget.setPointerCapture(event.pointerId)
    handleMove(event)
  }

  return (
    <div
      className="stick"
      aria-hidden="true"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onLostPointerCapture={() => move(0, 0)}
    >
      <span ref={knob} />
    </div>
  )
}

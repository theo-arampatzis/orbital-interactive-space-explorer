import { useEffect, useRef } from 'react'
import { BODIES } from '../data/bodies'
import { useOrbital } from '../store'

/** The list of bodies: a sidebar on a wide screen, a row to swipe on a phone. */
export function BodyList() {
  const selectedId = useOrbital((state) => state.selectedId)
  const select = useOrbital((state) => state.select)
  const list = useRef<HTMLUListElement>(null)

  // On a phone the row is wider than the screen, so bring the choice into view.
  useEffect(() => {
    list.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [selectedId])

  return (
    <nav className="bodies panel" aria-label="Sun and planets">
      <ul ref={list}>
        <li>
          <button
            type="button"
            aria-current={selectedId === null || undefined}
            onClick={() => select(null)}
          >
            Whole system
          </button>
        </li>
        {BODIES.map((body) => (
          <li key={body.id}>
            <button
              type="button"
              aria-current={selectedId === body.id || undefined}
              onClick={() => select(body.id)}
            >
              {/* The same surface map that is wrapped around the 3D sphere. */}
              <span className="thumb" style={{ backgroundImage: `url("${body.texture}")` }} />
              {body.name}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

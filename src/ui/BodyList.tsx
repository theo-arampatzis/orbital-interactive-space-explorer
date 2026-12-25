import { useEffect, useRef } from 'react'
import { BODIES } from '../data/bodies'
import { openPlanetId, useOrbital } from '../store'

/** The list of bodies: a sidebar on a wide screen, a row to swipe on a phone. */
export function BodyList() {
  const selectedId = useOrbital((state) => state.selectedId)
  const tripTo = useOrbital((state) => state.tripTo)
  const steered = useOrbital((state) => state.flying) || tripTo !== null
  const select = useOrbital((state) => state.select)
  // Moons join the list while their planet, or one of them, is selected or close by.
  const openId = useOrbital(openPlanetId)
  const shown = BODIES.filter((body) => !('planetId' in body) || body.planetId === openId)
  const list = useRef<HTMLUListElement>(null)

  // On a phone the row is wider than the screen, so bring the choice into view.
  useEffect(() => {
    list.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [selectedId, tripTo])

  return (
    <nav className="bodies panel" aria-label="Sun, planets and moons">
      <ul ref={list}>
        <li>
          <button
            type="button"
            aria-current={(selectedId === null && !steered) || undefined}
            onClick={() => select(null)}
          >
            Whole system
          </button>
        </li>
        {shown.map((body) => (
          <li key={body.id} className={'planetId' in body ? 'moon' : undefined}>
            <button
              type="button"
              aria-current={selectedId === body.id || tripTo === body.id || undefined}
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

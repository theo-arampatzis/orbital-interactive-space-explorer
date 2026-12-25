import { useEffect, useRef } from 'react'
import { BODIES, type Place } from '../data/bodies'
import { SMALL_WORLDS } from '../data/smallWorlds'
import { SPACECRAFT } from '../data/spacecraft'
import { openPlanetId, useOrbital } from '../store'

const GROUPS = {
  asteroids: { title: 'Asteroids and Pluto', places: SMALL_WORLDS },
  spacecraft: { title: 'Spacecraft', places: SPACECRAFT },
}

function Entry({ place }: { place: Place }) {
  const current = useOrbital((state) => state.selectedId === place.id || state.tripTo === place.id)
  const select = useOrbital((state) => state.select)
  return (
    <button type="button" aria-current={current || undefined} onClick={() => select(place.id)}>
      {/* The same surface map that is wrapped around the 3D sphere. */}
      {'texture' in place && place.texture ? (
        <span className="thumb" style={{ backgroundImage: `url("${place.texture}")` }} />
      ) : (
        // The colour of its line in the 3D view.
        <span className="thumb dot" style={{ backgroundColor: place.color }} />
      )}
      {place.name}
    </button>
  )
}

/** The list of places to visit: a sidebar on a wide screen, a row to swipe on a phone. */
export function BodyList() {
  const selectedId = useOrbital((state) => state.selectedId)
  const tripTo = useOrbital((state) => state.tripTo)
  const select = useOrbital((state) => state.select)
  const group = useOrbital((state) => state.group)
  // Moons join the list while their planet, or one of them, is selected.
  const openId = useOrbital(openPlanetId)
  const shown = BODIES.filter((body) => !('planetId' in body) || body.planetId === openId)
  const added = group && GROUPS[group]
  const list = useRef<HTMLUListElement>(null)

  // On a phone the row is wider than the screen, so bring the choice into view.
  useEffect(() => {
    list.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [selectedId, tripTo])

  // The group comes after the planets, which can be out of view.
  useEffect(() => {
    if (group && !useOrbital.getState().selectedId) {
      list.current?.querySelector('.group')?.scrollIntoView({ block: 'start', inline: 'start' })
    }
  }, [group])

  return (
    <nav className="bodies panel" aria-label="Places to visit">
      <ul ref={list}>
        <li>
          <button
            type="button"
            aria-current={(selectedId === null && tripTo === null) || undefined}
            onClick={() => select(null)}
          >
            Whole system
          </button>
        </li>
        {shown.map((body) => (
          <li key={body.id} className={'planetId' in body ? 'moon' : undefined}>
            <Entry place={body} />
          </li>
        ))}
        {added && (
          <li key={group} className="group">
            <h2>{added.title}</h2>
            <ul>
              {added.places.map((place) => (
                <li key={place.id}>
                  <Entry place={place} />
                </li>
              ))}
            </ul>
          </li>
        )}
      </ul>
    </nav>
  )
}

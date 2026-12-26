import { BODIES, type Place, type PlaceId } from '../data/bodies'
import { SMALL_WORLDS } from '../data/smallWorlds'
import { SPACECRAFT } from '../data/spacecraft'
import { useShallow } from 'zustand/react/shallow'
import { labelsOnScreen } from '../scene/bodiesOnScreen'
import { openPlanetId, showsCraft, showsSmallWorld, useOrbital } from '../store'

function register(id: PlaceId, element: HTMLElement) {
  labelsOnScreen.set(id, {
    element,
    x: 0,
    y: 0,
    above: 0,
    below: 0,
    width: 0,
    height: 0,
    wanted: false,
    shown: false,
    isBelow: false,
    fading: 0,
  })
  return () => {
    labelsOnScreen.delete(id)
  }
}

/** The names beside the bodies. React makes the buttons, and scene/OnScreen.tsx moves them. */
export function Labels() {
  const selectedId = useOrbital((state) => state.selectedId)
  const tripTo = useOrbital((state) => state.tripTo)
  const hoveredId = useOrbital((state) => state.hoveredId)
  const watching = useOrbital((state) => state.eclipse !== null)
  const select = useOrbital((state) => state.select)

  // Names of moons only close up. From afar they would cover the planet.
  const openId = useOrbital(openPlanetId)
  const craft = useOrbital(showsCraft)
  const worlds = useOrbital(useShallow((state) => SMALL_WORLDS.filter(({ id }) => showsSmallWorld(id)(state))))
  const named: Place[] = [
    ...BODIES.filter((body) =>
      'planetId' in body ? body.planetId === openId : !watching || body.id === 'earth',
    ),
    ...worlds,
    ...(craft ? SPACECRAFT : []),
  ]

  return (
    <div className="labels">
      {named.map((body) => (
        <button
          key={body.id}
          ref={(element) => (element ? register(body.id, element) : undefined)}
          type="button"
          className="body-label"
          data-active={body.id === hoveredId || body.id === selectedId || body.id === tripTo}
          // The list of bodies has the same buttons in a sensible order, so
          // the Tab key visits those and skips these.
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => select(body.id)}
        >
          {body.name}
        </button>
      ))}
    </div>
  )
}

import { useOrbital, type Group } from '../store'

const GROUPS: { id: Group; name: string }[] = [
  { id: 'asteroids', name: 'Asteroids' },
  { id: 'spacecraft', name: 'Spacecraft' },
]

/** What to add to the view, and the switch between the map and true scale. */
export function Modes() {
  const trueScale = useOrbital((state) => state.trueScale)
  const setScale = useOrbital((state) => state.setScale)
  const group = useOrbital((state) => state.group)
  const setGroup = useOrbital((state) => state.setGroup)
  const failed = useOrbital((state) => state.groupFailed)

  return (
    <div className="modes">
      {GROUPS.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          className="outlined"
          aria-pressed={group === id}
          onClick={() => setGroup(group === id ? null : id)}
        >
          {name}
        </button>
      ))}
      <button
        type="button"
        className="outlined"
        aria-pressed={trueScale}
        onClick={() => setScale(!trueScale)}
      >
        True scale
      </button>
      {failed && (
        <p className="hint" role="alert">
          The paths of the spacecraft did not load. Check your connection and try again.
        </p>
      )}
    </div>
  )
}

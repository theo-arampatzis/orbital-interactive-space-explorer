import { useOrbital } from '../store'

/** The switch between the map and true scale. */
export function Modes() {
  const trueScale = useOrbital((state) => state.trueScale)
  const setScale = useOrbital((state) => state.setScale)

  return (
    <div className="modes">
      <button
        type="button"
        className="outlined"
        aria-pressed={trueScale}
        onClick={() => setScale(!trueScale)}
      >
        True scale
      </button>
    </div>
  )
}

import { useOrbital } from '../store'

/** Switches for how to look at the solar system. */
export function Modes() {
  const flying = useOrbital((state) => state.flying)
  const fly = useOrbital((state) => state.fly)
  const select = useOrbital((state) => state.select)

  return (
    <div className="modes">
      <button
        type="button"
        className="outlined"
        aria-pressed={flying}
        onClick={() => (flying ? select(null) : fly())}
      >
        Fly freely
      </button>
    </div>
  )
}

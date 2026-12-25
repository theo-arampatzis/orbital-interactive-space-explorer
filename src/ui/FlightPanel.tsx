import { findBody } from '../data/bodies'
import { inSentence } from '../lib/format'
import { useOrbital } from '../store'
import { ThumbStick } from './ThumbStick'

/** On show while flying: where you are, how to steer, and the way back. */
export function FlightPanel() {
  const flying = useOrbital((state) => state.flying)
  const near = useOrbital((state) => findBody(state.nearId))
  const select = useOrbital((state) => state.select)
  if (!flying) return null

  return (
    <section className="flight" aria-label="Flying">
      <ThumbStick />
      <div className="panel">
        <div>
          <p>{near ? `Near ${inSentence(near)}` : 'Between the planets'}</p>
          <p className="hint keys">W A S D to fly, Q and E for down and up, Shift for faster. Drag to look.</p>
          <p className="hint touch">Stick to fly, drag the sky to look.</p>
        </div>
        <button type="button" className="outlined" onClick={() => select(null)}>
          Stop flying
        </button>
      </div>
    </section>
  )
}

import { Vector3 } from 'three'
import type { Spacecraft } from '../data/spacecraft'
import { formatDay, formatDuration, formatKm, formatShortDay, formatSpeed } from '../lib/format'
import { LIGHT_KM_PER_SECOND } from '../lib/light'
import { craftDistances } from '../lib/scale'
import { momentDays, phaseOf, trackSpan } from '../lib/tracks'
import { useOrbital } from '../store'
import { Figure } from './Figure'
import { useClockDays } from './useClockDays'

const SECONDS_PER_DAY = 86_400
const [before, after] = [new Vector3(), new Vector3()]

/** Where the craft is now, or why it is not there. */
function Now({ craft, days }: { craft: Spacecraft; days: number }) {
  const phase = phaseOf(craft, days)
  if (phase === 'waiting') {
    return <p className="hint">On this date it is still on the Earth. Pick a moment above to see it fly.</p>
  }
  if (phase === 'over') {
    return <p className="hint">{craft.ending} Pick a moment above to see it fly.</p>
  }
  // How far it gets in a minute gives its speed. The path may end within that minute.
  const step = 1 / 1440
  const start = Math.max(trackSpan(craft.id)[0], days - step)
  craftDistances(craft, start, before)
  const { sunKm, earthKm } = craftDistances(craft, start + step, after)
  const speed = after.distanceTo(before) / (step * SECONDS_PER_DAY)
  return (
    <dl>
      <Figure label="From the Sun">{formatKm(sunKm)}</Figure>
      <Figure label="From the Earth">{formatKm(earthKm)}</Figure>
      <Figure label="Its radio signal needs">{formatDuration(earthKm / LIGHT_KM_PER_SECOND)}</Figure>
      <Figure label="Speed">{formatSpeed(speed)}</Figure>
    </dl>
  )
}

/** The facts of a spacecraft, and its mission as a list of moments to go to. */
export function CraftPanel({ craft }: { craft: Spacecraft }) {
  const select = useOrbital((state) => state.select)
  const showMoment = useOrbital((state) => state.showMoment)
  const playMission = useOrbital((state) => state.playMission)
  const replay = useOrbital((state) => state.replay)
  const trueScale = useOrbital((state) => state.trueScale)
  const days = useClockDays()
  // The last moment that has passed. Its day counts from the start.
  const reached = craft.timeline.filter(({ date }) => Math.floor(momentDays(date) - 0.5) <= Math.floor(days - 0.5)).length - 1

  return (
    <>
      <div className="facts-title">
        <div aria-live="polite">
          <h2>{craft.name}</h2>
          <p>{craft.kind}</p>
        </div>
        <button type="button" className="outlined" onClick={() => select(null)}>
          Close
        </button>
      </div>

      <div className="facts-steps">
        {replay ? (
          <button type="button" className="outlined" onClick={() => select(craft.id)}>
            Go to the spacecraft
          </button>
        ) : (
          <button type="button" className="outlined" onClick={() => playMission(craft.id)}>
            Play the whole mission
          </button>
        )}
      </div>

      <h3>Timeline</h3>
      <ol className="timeline">
        {craft.timeline.map(({ date, title }, i) => (
          <li key={date} data-reached={i <= reached}>
            <button
              type="button"
              aria-current={i === reached ? 'step' : undefined}
              title={`Go to ${formatDay(momentDays(date))}`}
              onClick={() => showMoment(craft.id, date)}
            >
              <small>{formatShortDay(momentDays(date))}</small>
              {title}
            </button>
          </li>
        ))}
      </ol>

      <h3>On {formatDay(days)}</h3>
      <Now craft={craft} days={days} />

      <h3>Good to know</h3>
      <ul>
        {craft.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        <li>
          {trueScale
            ? `It has its real size here, ${craft.sizeM} metres at its longest. The shape is a simple sketch.`
            : `It is really ${craft.sizeM} metres long, and drawn far too large. The shape is a simple sketch.`}
        </li>
      </ul>
    </>
  )
}

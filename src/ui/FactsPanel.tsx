import { useEffect, useRef, type ReactNode } from 'react'
import { BODIES } from '../data/bodies'
import { comparedToEarth, formatNumber, formatOrbit, formatRange, formatRotation } from '../lib/format'
import { useOrbital } from '../store'

/** One figure, with an optional second line that helps to picture it. */
function Figure({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {children}
        {note && <small>{note}</small>}
      </dd>
    </div>
  )
}

/** Everything the app knows about the selected body, and the way to the next one. */
export function FactsPanel() {
  const selectedId = useOrbital((state) => state.selectedId)
  const select = useOrbital((state) => state.select)
  const panel = useRef<HTMLElement>(null)

  // A new body starts at the top, even if the last one was scrolled down.
  useEffect(() => {
    panel.current?.scrollTo(0, 0)
  }, [selectedId])

  const index = BODIES.findIndex((b) => b.id === selectedId)
  const body = BODIES[index]
  if (!body) return null

  const planet = 'orbit' in body ? body : null
  const isEarth = body.id === 'earth'
  const previous = BODIES[index - 1]
  const next = BODIES[index + 1]

  return (
    <section className="facts panel" ref={panel} aria-label="Facts">
      <div className="facts-title">
        {/* Screen readers announce the name when the selection changes. */}
        <div aria-live="polite">
          <h2>{body.name}</h2>
          <p>{body.kind}</p>
        </div>
        <button type="button" className="outlined" onClick={() => select(null)}>
          Close
        </button>
      </div>

      <dl>
        <Figure
          label="Diameter"
          note={isEarth ? undefined : comparedToEarth(body.diameterKm, 'diameterKm')}
        >
          {formatNumber(body.diameterKm)} km
        </Figure>
        <Figure
          label="Mass"
          note={isEarth ? undefined : comparedToEarth(body.massE24Kg, 'massE24Kg')}
        >
          {formatNumber(body.massE24Kg)} × 10<sup>24</sup> kg
        </Figure>
        {planet && (
          <>
            <Figure
              label="From the Sun"
              note={isEarth ? undefined : comparedToEarth(planet.distanceMillionKm, 'distanceMillionKm')}
            >
              {formatNumber(planet.distanceMillionKm)} million km
            </Figure>
            <Figure label="Closest to farthest" note="million km">
              {formatRange(planet)}
            </Figure>
            <Figure label="One orbit">{formatOrbit(planet.orbitalPeriodDays)}</Figure>
          </>
        )}
        <Figure
          label="One rotation"
          note={
            body.id === 'sun'
              ? 'slower near its poles'
              : body.rotationPeriodHours < 0
                ? 'spins backwards'
                : undefined
          }
        >
          {formatRotation(body.rotationPeriodHours)}
        </Figure>
        {planet && <Figure label="Known moons">{planet.knownMoons}</Figure>}
      </dl>

      <h3>Good to know</h3>
      <ul>
        {body.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>

      <div className="facts-steps">
        {previous && (
          <button type="button" className="outlined" onClick={() => select(previous.id)}>
            <span aria-hidden="true">‹</span> {previous.name}
          </button>
        )}
        {next && (
          <button type="button" className="outlined next" onClick={() => select(next.id)}>
            {next.name} <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
    </section>
  )
}

import { useEffect, useRef } from 'react'
import { BODIES, moonsOf, type Moon, type Planet } from '../data/bodies'
import { comparedToEarth, formatNumber, formatOrbit, formatRange, formatRotation } from '../lib/format'
import { stillPreferred, useOrbital } from '../store'
import { EclipsePanel } from './EclipsePanel'
import { Figure } from './Figure'

/** Everything the app knows about the selected body, and the way to the next one. */
export function FactsPanel() {
  const selectedId = useOrbital((state) => state.selectedId)
  const eclipse = useOrbital((state) => state.eclipse)
  const select = useOrbital((state) => state.select)
  const trueScale = useOrbital((state) => state.trueScale)
  const arrived = useOrbital((state) => state.arrived)
  const panel = useRef<HTMLElement>(null)

  // A new body starts at the top, even if the last one was scrolled down.
  useEffect(() => {
    panel.current?.scrollTo(0, 0)
  }, [selectedId])

  const index = BODIES.findIndex((b) => b.id === selectedId)
  const body = BODIES[index]
  if (eclipse) return <EclipsePanel key={eclipse.peak} eclipse={eclipse} />
  if (!body) return null

  const planet = 'orbit' in body ? (body as Planet) : null
  const moon = 'planetId' in body ? (body as Moon) : null
  const shownMoons = moonsOf(body.id).length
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

      {/* Its place is kept free until the camera has arrived, so that the figures do not jump. */}
      {trueScale && !stillPreferred && (
        <p className="hint" style={{ visibility: arrived ? 'visible' : 'hidden' }}>Pick another body to travel there at the speed of light.</p>
      )}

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
        {moon && (
          <>
            <Figure label={`From ${moon.kind.replace('Moon of ', '')}`}>
              {formatNumber(moon.distanceKm)} km
            </Figure>
            <Figure label="One orbit" note={moon.id === 'triton' ? 'goes backwards' : undefined}>
              {formatOrbit(moon.orbitalPeriodDays)}
            </Figure>
          </>
        )}
        <Figure
          label="One rotation"
          note={
            moon
              ? 'always shows its planet one side'
              : body.id === 'sun'
              ? 'slower near its poles'
              : body.rotationPeriodHours < 0
                ? 'spins backwards'
                : undefined
          }
        >
          {formatRotation(body.rotationPeriodHours)}
        </Figure>
        {planet && (
          <Figure
            label="Known moons"
            note={planet.knownMoons > shownMoons ? `largest shown here: ${shownMoons}` : undefined}
          >
            {planet.knownMoons}
          </Figure>
        )}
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

import { useEffect, useRef } from 'react'
import { BODIES, moonsOf, type Moon, type Place, type Planet } from '../data/bodies'
import { SMALL_WORLDS, findSmallWorld } from '../data/smallWorlds'
import { SPACECRAFT, findCraft } from '../data/spacecraft'
import { WAITING } from '../lib/clearArea'
import { comparedToEarth, formatNumber, formatOrbit, formatRange, formatRotation } from '../lib/format'
import { stillPreferred, useOrbital } from '../store'
import { CraftPanel } from './CraftPanel'
import { EclipsePanel } from './EclipsePanel'
import { Figure } from './Figure'
import { SmallWorldPanel } from './SmallWorldPanel'

/** The lists that the buttons for the previous and next place go through. */
const LISTS: Place[][] = [BODIES, SMALL_WORLDS, SPACECRAFT]

/** Everything the app knows about the selected body, and the way to the next one. */
export function FactsPanel() {
  const selectedId = useOrbital((state) => state.selectedId)
  const eclipse = useOrbital((state) => state.eclipse)
  const select = useOrbital((state) => state.select)
  const waiting = useOrbital((state) => state.factsWait)
  const panel = useRef<HTMLElement>(null)

  // A new body starts at the top, even if the last one was scrolled down.
  useEffect(() => {
    panel.current?.scrollTo(0, 0)
  }, [selectedId])

  // Facts that wait are not on the page, which takes the focus from a button in them. Give it back.
  const focused = useRef<Element | null>(null)
  useEffect(() => {
    if (waiting) {
      focused.current = panel.current?.contains(document.activeElement) ? document.activeElement : null
    } else {
      if (document.activeElement === document.body && focused.current instanceof HTMLElement) {
        focused.current.focus({ preventScroll: true })
      }
      focused.current = null
    }
  }, [waiting])

  if (eclipse) return <EclipsePanel key={eclipse.peak} eclipse={eclipse} />
  if (!selectedId) return null

  const list = LISTS.find((places) => places.some(({ id }) => id === selectedId))!
  const index = list.findIndex(({ id }) => id === selectedId)
  const previous = list[index - 1]
  const next = list[index + 1]
  const world = findSmallWorld(selectedId)
  const craft = findCraft(selectedId)

  return (
    <section className={`facts panel ${waiting ? WAITING : ''}`} ref={panel} aria-label="Facts">
      {craft ? (
        <CraftPanel craft={craft} />
      ) : world ? (
        <SmallWorldPanel world={world} />
      ) : (
        <BodyFacts body={BODIES[index]} />
      )}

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

/** The facts of the Sun, a planet or a moon. */
function BodyFacts({ body }: { body: (typeof BODIES)[number] }) {
  const select = useOrbital((state) => state.select)
  const trueScale = useOrbital((state) => state.trueScale)
  const arrived = useOrbital((state) => state.arrived)
  const planet = 'orbit' in body ? (body as Planet) : null
  const moon = 'planetId' in body ? (body as Moon) : null
  const shownMoons = moonsOf(body.id).length
  const isEarth = body.id === 'earth'

  return (
    <>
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
    </>
  )
}

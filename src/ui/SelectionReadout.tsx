import { PLANETS, SUN } from '../data/bodies'
import { useOrbital } from '../store'

const number = new Intl.NumberFormat('en')

function formatPeriod(days: number): string {
  return days < 1000 ? `${number.format(days)} days` : `${(days / 365.25).toFixed(1)} years`
}

/** Says what is selected, with a few key figures. */
export function SelectionReadout() {
  const selectedId = useOrbital((state) => state.selectedId)
  const planet = PLANETS.find((p) => p.id === selectedId)
  const body = selectedId === 'sun' ? SUN : planet

  return (
    <section className="readout" aria-live="polite" aria-label="Selected body" hidden={!body}>
      {body && (
        <>
          <h2>{body.name}</h2>
          <p>{body.kind}</p>
          <dl>
            <dt>Diameter</dt>
            <dd>{number.format(body.diameterKm)} km</dd>
            {planet && (
              <>
                <dt>From the Sun</dt>
                <dd>{number.format(planet.distanceMillionKm)} million km</dd>
                <dt>One orbit</dt>
                <dd>{formatPeriod(planet.orbitalPeriodDays)}</dd>
              </>
            )}
          </dl>
        </>
      )}
    </section>
  )
}

import type { SmallWorld } from '../data/smallWorlds'
import { comparedToEarth, formatNumber, formatOrbit, formatRotation } from '../lib/format'
import { useOrbital } from '../store'
import { Figure } from './Figure'

/** The facts of an asteroid or dwarf planet. */
export function SmallWorldPanel({ world }: { world: SmallWorld }) {
  const select = useOrbital((state) => state.select)
  return (
    <>
      <div className="facts-title">
        <div aria-live="polite">
          <h2>{world.name}</h2>
          <p>{world.kind}</p>
        </div>
        <button type="button" className="outlined" onClick={() => select(null)}>
          Close
        </button>
      </div>

      <dl>
        <Figure label="Average width">
          {world.diameterKm < 1 ? `${world.diameterKm * 1000} m` : `${formatNumber(world.diameterKm)} km`}
        </Figure>
        <Figure label="From the Sun" note={comparedToEarth(world.distanceMillionKm, 'distanceMillionKm')}>
          {formatNumber(world.distanceMillionKm)} million km
        </Figure>
        <Figure label="One orbit">{formatOrbit(world.orbitalPeriodDays)}</Figure>
        <Figure label="One rotation" note={world.rotationPeriodHours < 0 ? 'spins backwards' : undefined}>
          {formatRotation(world.rotationPeriodHours)}
        </Figure>
      </dl>

      <h3>Good to know</h3>
      <ul>
        {world.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        {!world.texture && (
          <li>Its length and width here are real where they are known. The dents are made up.</li>
        )}
      </ul>
    </>
  )
}

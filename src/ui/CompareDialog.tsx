import { useState, type ReactNode } from 'react'
import { BODIES, findBody, type BodyId, type Moon, type Planet } from '../data/bodies'
import { capitalised, formatNumber, formatOrbit, formatRotation, formatTimes, inSentence } from '../lib/format'
import { ComparisonView } from '../scene/ComparisonView'
import { useOrbital } from '../store'
import { Dialog } from './Dialog'

type AnyBody = (typeof BODIES)[number]
const asPlanet = (body: AnyBody) => ('orbit' in body ? (body as Planet) : null)
const asMoon = (body: AnyBody) => ('planetId' in body ? (body as Moon) : null)

/** At this many times the size, the smaller body is less than about two pixels wide. */
const TOO_SMALL = 200

const ROWS: { label: string; value: (body: AnyBody) => ReactNode }[] = [
  { label: 'Diameter', value: (body) => `${formatNumber(body.diameterKm)} km` },
  {
    label: 'Mass',
    value: (body) => (
      <>
        {formatNumber(body.massE24Kg)} × 10<sup>24</sup> kg
      </>
    ),
  },
  {
    label: 'From the Sun',
    value: (body) => {
      const planet = asPlanet(body) ?? asPlanet(findBody(asMoon(body)?.planetId ?? null) ?? body)
      return planet && `${formatNumber(planet.distanceMillionKm)} million km`
    },
  },
  {
    label: 'One orbit',
    value: (body) => {
      const days = (asPlanet(body) ?? asMoon(body))?.orbitalPeriodDays
      return days && formatOrbit(days)
    },
  },
  { label: 'One rotation', value: (body) => formatRotation(body.rotationPeriodHours) },
  {
    label: 'Tilt of the axis',
    value: (body) => {
      const planet = asPlanet(body)
      return planet && `${planet.axialTiltDeg}°`
    },
  },
  { label: 'Known moons', value: (body) => asPlanet(body)?.knownMoons },
]

function BodySelect({ label, value, onChange }: { label: string; value: BodyId; onChange: (id: BodyId) => void }) {
  return (
    <select
      className="outlined"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as BodyId)}
    >
      {BODIES.map((body) => (
        <option key={body.id} value={body.id}>
          {body.name}
        </option>
      ))}
    </select>
  )
}

/** Two bodies side by side, at their true sizes, with their figures underneath. */
export function CompareDialog({ onClose }: { onClose: () => void }) {
  const selectedId = useOrbital((state) => state.selectedId)
  const [leftId, setLeftId] = useState<BodyId>('earth')
  const [rightId, setRightId] = useState<BodyId>(
    selectedId !== 'earth' ? (findBody(selectedId)?.id ?? 'jupiter') : 'jupiter',
  )
  const left = findBody(leftId)!
  const right = findBody(rightId)!
  const [small, big] = left.diameterKm < right.diameterKm ? [left, right] : [right, left]
  const times = big.diameterKm / small.diameterKm

  return (
    <Dialog title="Compare" onClose={onClose}>
      <div className="compare-choice">
        <BodySelect label="First body" value={leftId} onChange={setLeftId} />
        <BodySelect label="Second body" value={rightId} onChange={setRightId} />
      </div>
      <div className="compare-view" role="img" aria-label={`${left.name} and ${right.name} at their true sizes`}>
        <ComparisonView bodies={[left, right]} />
      </div>
      <p className="hint" aria-live="polite">
        {small === big || leftId === rightId
          ? 'Pick two different bodies to compare them.'
          : `True sizes. ${capitalised(inSentence(big))} is ${formatTimes(times)} times as wide as ${inSentence(small)}, and has ${formatTimes(big.massE24Kg / small.massE24Kg)} times the mass.`}
        {times > TOO_SMALL && ` ${capitalised(inSentence(small))} is almost too small to see here.`}
      </p>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">{left.name}</th>
            <th scope="col">{right.name}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ label, value }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value(left) ?? '–'}</td>
              <td>{value(right) ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  )
}

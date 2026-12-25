import { invalidate } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { findPlace } from '../data/bodies'
import { formatDuration, formatSpeed, inSentence } from '../lib/format'
import { LIGHT_KM_PER_SECOND, ship } from '../lib/light'
import { useOrbital } from '../store'

/** The speed and the way to go, ten times a second, which is as fast as anyone reads. */
function useShip() {
  const [reading, setReading] = useState({ kmPerSecond: 0, kmToGo: 0 })
  useEffect(() => {
    const timer = setInterval(() => {
      const { kmPerSecond, kmToGo } = ship
      setReading((last) =>
        last.kmPerSecond === kmPerSecond && last.kmToGo === kmToGo ? last : { kmPerSecond, kmToGo },
      )
    }, 100)
    return () => clearInterval(timer)
  }, [])
  return reading
}

function Speed({ kmPerSecond }: { kmPerSecond: number }) {
  const playing = useOrbital((state) => state.playing)
  if (!playing) return <p>Time stands still. Press play to move on.</p>
  return <p>At {formatSpeed(kmPerSecond)}</p>
}

function Travelling() {
  const goal = useOrbital((state) => findPlace(state.tripTo))
  const { kmPerSecond, kmToGo } = useShip()

  function hurry() {
    ship.hurry = true
    invalidate()
  }

  return (
    <section className="trip" aria-label="Travelling">
      <div className="panel">
        <div>
          <p>Travelling to {goal && inSentence(goal)}</p>
          <Speed kmPerSecond={kmPerSecond} />
          <p className="hint">
            Light needs {formatDuration(kmToGo / LIGHT_KM_PER_SECOND)} for the rest. Let time run
            faster to see it in less.
          </p>
        </div>
        <button type="button" className="outlined" onClick={hurry}>
          Arrive now
        </button>
      </div>
    </section>
  )
}

/** On show at true scale: the trip you are on, or what the dots are. */
export function TripPanel() {
  const travelling = useOrbital((state) => state.tripTo !== null)
  const lookingAtDots = useOrbital((state) => state.trueScale && state.selectedId === null)
  if (travelling) return <Travelling />
  if (!lookingAtDots) return null
  return (
    <section className="trip" aria-label="True scale">
      <div className="panel">
        <p>
          Everything has its real size now. From here the planets are too small to see, so dots mark
          them. Pick one to go there.
        </p>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { clock } from '../lib/clock'
import { nextEclipses, type Eclipse } from '../lib/eclipses'
import { eclipseName, formatShortDay, formatPlace, formatTime } from '../lib/format'
import { useOrbital } from '../store'
import { Dialog } from './Dialog'

const PAGE = 8

/** The next eclipses after the simulated date, to pick one to watch. */
export function EclipsesDialog({ onClose }: { onClose: () => void }) {
  const showEclipse = useOrbital((state) => state.showEclipse)
  const [eclipses, setEclipses] = useState<Eclipse[]>(() => nextEclipses(clock.days, PAGE))

  return (
    <Dialog title="Next eclipses" onClose={onClose}>
      <p className="hint">
        Counted from the date in the time bar. In a solar eclipse the Moon’s shadow falls on the
        Earth. In a lunar eclipse the Moon goes through the Earth’s shadow.
      </p>
      <ul className="eclipses">
        {eclipses.map((eclipse) => (
          <li key={eclipse.peak}>
            <button
              type="button"
              onClick={() => {
                showEclipse(eclipse)
                onClose()
              }}
            >
              <span>
                {formatShortDay(eclipse.peak)}
                <small>{formatTime(eclipse.peak)} UTC</small>
              </span>
              <span>
                {eclipseName(eclipse)}
                <small>
                  {eclipse.kind === 'solar'
                    ? `deepest at ${formatPlace(eclipse.latitude, eclipse.longitude)}`
                    : eclipse.type === 'penumbral'
                      ? 'half-shade only, hard to notice'
                      : 'seen wherever the Moon is up'}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="outlined"
        onClick={() => setEclipses([...eclipses, ...nextEclipses(eclipses.at(-1)!.end, PAGE)])}
      >
        Show later ones
      </button>
    </Dialog>
  )
}

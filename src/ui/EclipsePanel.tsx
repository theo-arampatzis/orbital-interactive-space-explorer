import { WAITING } from '../lib/clearArea'
import { setClock } from '../lib/clock'
import type { Eclipse } from '../lib/eclipses'
import { eclipseName, formatDay, formatPlace, formatTime } from '../lib/format'
import { useOrbital } from '../store'
import { LunarPicture, SolarPicture, lunarView, solarView } from './EclipseView'
import { Figure } from './Figure'
import { useClockDays } from './useClockDays'

const WHAT_HAPPENS: Record<string, string> = {
  'solar total':
    'The Moon covers the whole Sun, but only for people inside the small dark spot, which the ring on the globe marks. In the wide soft shade around it, they see a part of the Sun covered.',
  'solar annular':
    'The Moon is in the far part of its oval orbit, so it looks too small to cover the Sun. A bright ring stays around it.',
  'solar hybrid':
    'The Moon only just covers the Sun. The middle of the path sees a total eclipse, and the ends see a bright ring.',
  'solar partial':
    'The dark middle of the Moon’s shadow misses the Earth. Only the soft outer shade lands, so nobody sees the whole Sun covered.',
  'lunar total':
    'The whole Moon goes through the Earth’s dark shadow. It turns red, because the Earth’s air bends some red light into the shadow.',
  'lunar partial': 'Only a part of the Moon goes through the Earth’s dark shadow.',
  'lunar penumbral':
    'The Moon goes only through the soft outer part of the Earth’s shadow. It gets a little darker, and most people would not notice.',
}

/** Takes the place of the facts while an eclipse is on show. */
export function EclipsePanel({ eclipse }: { eclipse: Eclipse }) {
  const select = useOrbital((state) => state.select)
  const setPlaying = useOrbital((state) => state.setPlaying)
  const waiting = useOrbital((state) => state.factsWait)
  const days = useClockDays()
  const solar = eclipse.kind === 'solar'
  const { covered } = solar ? solarView(eclipse, days) : lunarView(days)

  function goTo(time: number, playing: boolean) {
    setClock(time)
    setPlaying(playing)
  }

  return (
    <section className={`facts panel ${waiting ? WAITING : ''}`} aria-label="Eclipse">
      <div className="facts-title">
        <div aria-live="polite">
          <h2>{eclipseName(eclipse)}</h2>
          <p>{formatDay(eclipse.peak)}</p>
        </div>
        <button
          type="button"
          className="outlined"
          onClick={() => select(solar ? 'earth' : 'moon')}
        >
          Close
        </button>
      </div>

      {solar ? (
        <SolarPicture eclipse={eclipse} days={days} />
      ) : (
        <LunarPicture eclipse={eclipse} days={days} />
      )}
      <p className="hint">
        {solar
          ? `The view from ${formatPlace(eclipse.latitude, eclipse.longitude)}, where it is deepest.`
          : 'The Moon and the Earth’s shadow. The inner circle is the dark part.'}{' '}
        Real proportions.
      </p>

      <dl>
        <Figure label="Time now">{formatTime(days)} UTC</Figure>
        <Figure label={solar ? 'Sun covered there' : 'Moon in dark shadow'}>
          {Math.floor(covered * 100)}%
        </Figure>
        <Figure label="Deepest at">{formatTime(eclipse.peak)} UTC</Figure>
        <Figure label="Start to end">
          {formatTime(eclipse.start)} to {formatTime(eclipse.end)}
        </Figure>
      </dl>

      <div className="facts-steps">
        <button type="button" className="outlined" onClick={() => goTo(eclipse.start, true)}>
          Play from start
        </button>
        <button type="button" className="outlined next" onClick={() => goTo(eclipse.peak, false)}>
          Deepest moment
        </button>
      </div>

      <h3>What happens</h3>
      <ul>
        <li>{WHAT_HAPPENS[`${eclipse.kind} ${eclipse.type}`]}</li>
        <li>
          It does not happen every month, because the Moon’s orbit is tilted by 5 degrees. The Moon
          usually passes above or below the line from the Sun to the Earth.
        </li>
      </ul>
      <h3>How real is this?</h3>
      <ul>
        <li>
          {solar
            ? 'In the 3D view the Moon is far too close to the Earth. The shadow does not come from the picture. It is worked out from the real sizes and distances, so its size and its place on the globe are right to about a degree.'
            : 'In the 3D view the Earth is far too close to the Moon. The shadow is worked out from the real sizes and distances. The red is drawn brighter than it really is.'}
        </li>
        <li>
          Times agree with NASA’s to about 2 minutes for 2021 to 2030. Far from today they are less
          exact.
        </li>
      </ul>
    </section>
  )
}

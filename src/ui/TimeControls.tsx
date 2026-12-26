import { useEffect, useRef, type ChangeEvent } from 'react'
import { clockDate, daysFromMs, setClock } from '../lib/clock'
import { SPEEDS, TRUE_SCALE_SPEEDS, useOrbital } from '../store'

/** Play or pause, how fast time runs, and the date it has reached. */
export function TimeControls() {
  const playing = useOrbital((state) => state.playing)
  const daysPerSecond = useOrbital((state) => state.daysPerSecond)
  const trueScale = useOrbital((state) => state.trueScale)
  const setPlaying = useOrbital((state) => state.setPlaying)
  const setSpeed = useOrbital((state) => state.setSpeed)
  const date = useRef<HTMLInputElement>(null)

  // Ten times a second is as fast as anyone can read. The field is left alone
  // while someone is typing in it.
  useEffect(() => {
    function showDate() {
      const field = date.current
      if (!field || field === document.activeElement) return
      const today = clockDate()
      if (field.value !== today) field.value = today
    }
    showDate()
    const timer = setInterval(showDate, 100)
    return () => clearInterval(timer)
  }, [])

  /** An eclipse is a view of one day, so another date ends it. */
  function leaveEclipse() {
    const { eclipse, selectedId, select } = useOrbital.getState()
    if (eclipse) select(selectedId)
  }

  /** Goes to the chosen date and stops there, so there is time to look. */
  function handleDate(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target
    // A half-typed year such as 0202 is out of range, so it is ignored.
    if (!field.value || !field.validity.valid) return
    leaveEclipse()
    setClock(daysFromMs(Date.parse(`${field.value}T12:00Z`)))
    setPlaying(false)
  }

  function goToNow() {
    leaveEclipse()
    setClock(daysFromMs(Date.now()))
  }

  return (
    <section className="time panel" aria-label="Time">
      <button
        type="button"
        className="play"
        aria-label={playing ? 'Pause' : 'Play'}
        title={playing ? 'Pause' : 'Play'}
        onClick={() => setPlaying(!playing)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path fill="currentColor" d={playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M4 1.5 14 8 4 14.5z'} />
        </svg>
      </button>
      <select
        aria-label="Speed, in simulated time per second"
        value={daysPerSecond}
        onChange={(event) => setSpeed(Number(event.target.value))}
      >
        {(trueScale ? TRUE_SCALE_SPEEDS : SPEEDS).map((speed) => (
          <option key={speed.label} value={speed.daysPerSecond}>
            {speed.label}
          </option>
        ))}
      </select>
      <input
        ref={date}
        type="date"
        aria-label="Simulated date"
        min="1800-01-01"
        max="2999-12-31"
        onChange={handleDate}
      />
      <button type="button" onClick={goToNow}>
        Now
      </button>
    </section>
  )
}

// The simulated time. It changes on every frame, so it is a plain object and
// not in the store: React should not re-render the page 60 times a second.
// The 3D scene reads it in useFrame, and the date field reads it ten times a second.

const MS_PER_DAY = 86_400_000
/** Noon on 1 January 2000, the moment the figures in data/bodies.ts belong to. */
const EPOCH_MS = Date.UTC(2000, 0, 1, 12)

/** A frame longer than this means the tab was hidden, so do not catch up. */
const LONGEST_FRAME_SECONDS = 0.1

export const daysFromMs = (ms: number) => (ms - EPOCH_MS) / MS_PER_DAY
export const dateFromDays = (days: number) => new Date(EPOCH_MS + days * MS_PER_DAY)

/**
 * Clocks on the Earth are corrected now and then to follow its slightly uneven spin. The
 * formulas for the Moon and the axes want a steady time, which is 69 seconds ahead of
 * clocks today. In other centuries the gap is a different one, by a minute or more.
 */
const STEADY_AHEAD_DAYS = 69 / 86_400
export const steadyDays = (days: number) => days + STEADY_AHEAD_DAYS

export const clock = {
  /** Days since the epoch. Sets where each planet is on its orbit. */
  days: daysFromMs(Date.now()),
}

/**
 * Time for a motion that has a speed limit. A planet that turns too far between two
 * frames seems to flicker or run backwards, like the wheels of a car in a film. So above
 * the limit this time runs behind the real one. At or below it, and when paused, the two
 * are the same, and what you see is right for the date.
 */
export class LimitedTime {
  days = clock.days
  constructor(readonly maxDaysPerSecond: number) {
    limitedTimes.push(this)
  }
}
const limitedTimes: LimitedTime[] = []

/** The spins of all bodies: at most six hours per second. */
export const spinTime = new LimitedTime(0.25)

/** Moves the clock on by one frame. A speed of 0 is a pause. */
export function advanceClock(frameSeconds: number, daysPerSecond: number) {
  const seconds = Math.min(frameSeconds, LONGEST_FRAME_SECONDS)
  clock.days += seconds * daysPerSecond
  for (const time of limitedTimes) {
    if (daysPerSecond <= time.maxDaysPerSecond) time.days = clock.days
    else time.days += seconds * time.maxDaysPerSecond
  }
}

/** Goes straight to another time. */
export function setClock(days: number) {
  clock.days = days
  for (const time of limitedTimes) time.days = days
  for (const listener of jumpListeners) listener()
}

const jumpListeners = new Set<() => void>()

/** Calls back after each jump. While paused, that is the only way the scene can notice one. */
export function onClockJump(listener: () => void): () => void {
  jumpListeners.add(listener)
  return () => jumpListeners.delete(listener)
}

/** The simulated date as YYYY-MM-DD, the form a date field uses. */
export function clockDate(): string {
  return dateFromDays(clock.days).toISOString().slice(0, 10)
}

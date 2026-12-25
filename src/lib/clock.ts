// The simulated time. It changes on every frame, so it is a plain object and
// not in the store: React should not re-render the page 60 times a second.
// The 3D scene reads it in useFrame, and the date field reads it ten times a second.

const MS_PER_DAY = 86_400_000
/** Noon on 1 January 2000, the moment the planets' starting angles belong to. */
const EPOCH_MS = Date.UTC(2000, 0, 1, 12)

/**
 * The most time the spins are shown per real second, in days: six hours. Faster
 * than this, a planet turns so far between two frames that it seems to flicker or
 * run backwards, like the wheels of a car in a film.
 */
const MAX_SPIN_DAYS_PER_SECOND = 0.25

/** A frame longer than this means the tab was hidden, so do not catch up. */
const LONGEST_FRAME_SECONDS = 0.1

export const daysFromMs = (ms: number) => (ms - EPOCH_MS) / MS_PER_DAY

export const clock = {
  /** Days since the epoch. Sets where each planet is on its orbit. */
  days: daysFromMs(Date.now()),
  /** Days of spin shown so far. Runs slower than `days` at high speed. */
  spinDays: 0,
}

/** Moves the clock on by one frame. */
export function advanceClock(frameSeconds: number, daysPerSecond: number) {
  const seconds = Math.min(frameSeconds, LONGEST_FRAME_SECONDS)
  clock.days += seconds * daysPerSecond
  clock.spinDays += seconds * Math.min(daysPerSecond, MAX_SPIN_DAYS_PER_SECOND)
}

/** The simulated date as YYYY-MM-DD, the form a date field uses. */
export function clockDate(): string {
  return new Date(EPOCH_MS + clock.days * MS_PER_DAY).toISOString().slice(0, 10)
}

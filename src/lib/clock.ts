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

/** A motion that is off its real place goes this part faster or slower until it is there. Too little to notice. */
const CATCH_UP = 0.2

/** The highest speed there is, in days per second. */
const TOP_SPEED = 100
/** Ten times the speed shows as about twice the speed, once a motion can no longer keep up. */
const SQUEEZE = 1 / 3

/**
 * Time for a turning motion that could get too fast to see. A planet that turns too far between two
 * frames seems to flicker or run backwards, like the wheels of a car in a film. So at high speeds
 * this time runs slower than the real one, but a higher speed always looks faster than a lower one.
 *
 * It then falls behind. At a speed that it can keep up with, it makes up for that little by little.
 * A pause stops it where it is. Going to a date puts it in its real place.
 */
export class LimitedTime {
  days = clock.days
  constructor(
    /** Days per second that it shows at the highest speed. */
    readonly topDaysPerSecond: number,
    /** How long one turn takes. */
    readonly turnDays: number,
  ) {
    limitedTimes.push(this)
  }

  /** The speed it has when the clock runs at `daysPerSecond`. */
  shownSpeed(daysPerSecond: number): number {
    return Math.min(daysPerSecond, this.topDaysPerSecond * (daysPerSecond / TOP_SPEED) ** SQUEEZE)
  }

  /** Follows the clock, which has just moved on by so many seconds. */
  advance(seconds: number, daysPerSecond: number) {
    const shown = this.shownSpeed(daysPerSecond)
    this.days += seconds * shown
    if (shown < daysPerSecond) return
    // Whole turns do not show, so it goes the short way to the nearest one: at most half a turn.
    const lag = this.days - clock.days
    const missing = Math.round(lag / this.turnDays) * this.turnDays - lag
    const most = seconds * shown * CATCH_UP
    this.days += Math.min(most, Math.max(-most, missing))
  }
}
const limitedTimes: LimitedTime[] = []

const spinTimes = new Map<number, LimitedTime>()

/** The time that a spin runs on, for one full turn in so many days. At most 0.6 turns of the Earth per second. */
export function spinTime(turnDays: number): LimitedTime {
  let time = spinTimes.get(turnDays)
  if (!time) spinTimes.set(turnDays, (time = new LimitedTime(0.6, turnDays)))
  return time
}

/** Moves the clock on by one frame. A speed of 0 is a pause. */
export function advanceClock(frameSeconds: number, daysPerSecond: number) {
  const seconds = Math.min(frameSeconds, LONGEST_FRAME_SECONDS)
  clock.days += seconds * daysPerSecond
  for (const time of limitedTimes) time.advance(seconds, daysPerSecond)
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

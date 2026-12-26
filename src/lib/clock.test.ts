import { afterEach, describe, expect, it, vi } from 'vitest'
import { LimitedTime, advanceClock, clock, clockDate, daysFromMs, onClockJump, setClock, spinTime } from './clock'

afterEach(() => setClock(0))

describe('simulated time', () => {
  it('counts days from noon on 1 January 2000', () => {
    setClock(0)
    expect(clockDate()).toBe('2000-01-01')
    setClock(daysFromMs(Date.parse('2026-08-12T12:00Z')))
    expect(clockDate()).toBe('2026-08-12')
  })

  it('runs equally fast on a slow and a fast screen', () => {
    setClock(0)
    for (let i = 0; i < 120; i++) advanceClock(1 / 120, 10)
    const fast = clock.days
    setClock(0)
    for (let i = 0; i < 30; i++) advanceClock(1 / 30, 10)
    expect(clock.days).toBeCloseTo(fast, 9)
    expect(fast).toBeCloseTo(10, 9)
  })

  it('does not jump ahead after the tab was hidden for an hour', () => {
    setClock(0)
    advanceClock(3600, 10)
    expect(clock.days).toBeLessThanOrEqual(1)
  })

  describe('spins and moons', () => {
    const SPEEDS = [1 / 144, 1 / 24, 1, 10, 100]
    // Psyche, Jupiter, the Earth and Mercury turn. Io, Titan and the Moon go around.
    const times = [
      ...[0.175, 0.41, 1, 58.6].map((days) => spinTime(days)),
      ...[1.77, 15.95, 27.32].map((days) => new LimitedTime(days / 1.5, days)),
    ]
    /** Degrees in one frame. */
    const step = (time: LimitedTime, speed: number) => {
      const before = time.days
      advanceClock(1 / 60, speed)
      return ((time.days - before) / time.turnDays) * 360
    }

    it('turn visibly faster at each higher speed, and never too fast to follow', () => {
      for (const time of times) {
        setClock(0)
        const steps = SPEEDS.map((speed) => step(time, speed))
        for (let i = 1; i < steps.length; i++) expect(steps[i] / steps[i - 1]).toBeGreaterThan(2)
        expect(steps[4]).toBeLessThan(25)
        // At 1 hour per second and slower they have their real speed.
        expect(steps[1]).toBeCloseTo((360 * SPEEDS[1]) / 60 / time.turnDays, 9)
      }
    })

    it('have the new speed at once after every change, also when they were behind', () => {
      for (const time of times) {
        for (const from of SPEEDS) {
          for (const to of [0, ...SPEEDS]) {
            setClock(0)
            let before = 0
            for (let i = 0; i < 200; i++) before = step(time, from)
            const own = (time.shownSpeed(to) / 60 / time.turnDays) * 360
            for (let i = 0; i < 20; i++) {
              const after = step(time, to)
              expect(after).toBeGreaterThanOrEqual(own * 0.79)
              expect(after).toBeLessThanOrEqual(own * 1.21)
              if (to < from) expect(after).toBeLessThan(before)
              if (to > from) expect(after).toBeGreaterThan(before)
            }
          }
        }
      }
    })

    it('get to their real place in the end, and at once when a date is chosen', () => {
      const moon = times[5]
      const off = () => Math.abs(Math.sin(((moon.days - clock.days) / moon.turnDays) * Math.PI))
      setClock(0)
      for (let i = 0; i < 200; i++) advanceClock(1 / 60, 10)
      expect(off()).toBeGreaterThan(0.01)
      for (let i = 0; i < 60 * 60; i++) advanceClock(1 / 60, 1)
      expect(off()).toBeLessThan(1e-9)
      for (let i = 0; i < 200; i++) advanceClock(1 / 60, 10)
      setClock(clock.days)
      expect(moon.days).toBe(clock.days)
    })
  })

  it('tells listeners about a jump, until they stop listening', () => {
    const listener = vi.fn()
    const stop = onClockJump(listener)
    setClock(5)
    advanceClock(0.1, 1)
    stop()
    setClock(6)
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

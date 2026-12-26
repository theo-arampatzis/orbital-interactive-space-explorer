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

  it('slows fast spins down, and stops them at once when paused', () => {
    setClock(0)
    const spin = spinTime(1)
    for (let i = 0; i < 37; i++) advanceClock(1 / 60, 100)
    expect(spin.days).toBeLessThan(clock.days)
    // Whole turns do not show.
    const turn = () => ((spin.days % 1) + 1) % 1
    const stopped = turn()
    for (let i = 0; i < 10; i++) advanceClock(1 / 60, 0)
    expect(turn()).toBeCloseTo(stopped, 9)
    // A date puts them in their real place.
    setClock(clock.days)
    expect(spin.days).toBe(clock.days)
  })

  it('goes to a lower speed at once, and never faster than before', () => {
    setClock(0)
    const moon = new LimitedTime(6.4, 16)
    for (let i = 0; i < 200; i++) advanceClock(1 / 60, 10)
    const turn = () => ((moon.days % 16) + 16) % 16
    let last = turn()
    for (let i = 0; i < 60 * 60; i++) {
      advanceClock(1 / 60, 1)
      const step = (turn() - last + 16) % 16
      expect(step).toBeGreaterThan(0.79 / 60)
      expect(step).toBeLessThan(1.21 / 60)
      last = turn()
    }
    // By now it has also made up for the difference.
    expect(moon.days).toBeCloseTo(clock.days, 9)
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

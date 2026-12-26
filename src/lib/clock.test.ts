import { afterEach, describe, expect, it, vi } from 'vitest'
import { advanceClock, clock, clockDate, daysFromMs, onClockJump, setClock, spinTime } from './clock'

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

  it('slows fast spins down, and lets them run on to the right place when paused', () => {
    setClock(0)
    const spin = spinTime(1)
    for (let i = 0; i < 37; i++) advanceClock(1 / 60, 100)
    expect(spin.days).toBeLessThan(clock.days)
    // Whole turns do not show, so only the part of a turn counts.
    const turn = () => ((spin.days % 1) + 1) % 1
    let [last, frames, travelled] = [turn(), 0, 0]
    for (let going = true; going; frames++) {
      going = advanceClock(1 / 60, 0)
      const step = (turn() - last + 1) % 1
      // Never a jump, and never backwards.
      expect(step).toBeLessThan(0.06)
      travelled += step
      last = turn()
    }
    expect(spin.days).toBe(clock.days)
    expect(travelled).toBeLessThan(1)
    expect(frames / 60).toBeLessThan(3)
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

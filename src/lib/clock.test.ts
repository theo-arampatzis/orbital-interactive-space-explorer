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

  it('slows fast spins down, and makes them right again when paused', () => {
    setClock(0)
    advanceClock(0.1, 100)
    expect(spinTime.days).toBeLessThan(clock.days)
    advanceClock(0.1, 0)
    expect(spinTime.days).toBe(clock.days)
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

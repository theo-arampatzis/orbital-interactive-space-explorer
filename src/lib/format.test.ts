import { describe, expect, it } from 'vitest'
import { findBody, type Planet } from '../data/bodies'
import {
  comparedToEarth,
  formatDuration,
  formatOrbit,
  formatPlace,
  formatRange,
  formatRotation,
  formatSpeed,
  inSentence,
} from './format'

describe('text for people', () => {
  it('picks a unit that suits the length', () => {
    expect(formatOrbit(365.2)).toBe('365.2 days')
    expect(formatOrbit(4331)).toBe('11.9 years')
    expect(formatRotation(9.9)).toBe('9.9 hours')
    // The minus sign only means backwards.
    expect(formatRotation(-5832.6)).toBe('243 days')
  })

  it('compares with the Earth', () => {
    expect(comparedToEarth(142_984, 'diameterKm')).toBe('11.2 × Earth')
    expect(formatRange(findBody('earth') as Planet)).toBe('147.1 to 152.1')
  })

  it('names places and bodies the way people say them', () => {
    expect(formatPlace(65.2, -25.2)).toBe('65° N, 25° W')
    expect(formatPlace(-32, 49)).toBe('32° S, 49° E')
    expect(inSentence(findBody('moon')!)).toBe('the Moon')
    expect(inSentence(findBody('mars')!)).toBe('Mars')
  })
})

describe('trips', () => {
  it('writes how long light needs', () => {
    expect(formatDuration(1.28)).toBe('1.3 s')
    expect(formatDuration(499)).toBe('8 min 19 s')
    expect(formatDuration(59.7)).toBe('1 min 0 s')
    expect(formatDuration(15_000)).toBe('4 h 10 min')
  })

  it('writes a speed next to light, or in km', () => {
    expect(formatSpeed(299_792.458)).toBe('the speed of light')
    expect(formatSpeed(150_000)).toBe('50% of the speed of light')
    expect(formatSpeed(30)).toBe('30 km per second')
  })
})

import { PLANETS } from '../data/bodies'

const EARTH = PLANETS.find((planet) => planet.id === 'earth')!

const plain = new Intl.NumberFormat('en')
const short = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 })

export const formatNumber = (value: number) => plain.format(value)

/** For example "11.2 × Earth". Big round figures mean more next to a known one. */
export function comparedToEarth(
  value: number,
  figure: 'diameterKm' | 'massE24Kg' | 'distanceAu',
): string {
  return `${short.format(value / EARTH[figure])} × Earth`
}

/** Long orbits in years, short ones in days. */
export function formatOrbit(days: number): string {
  return days < 1000 ? `${plain.format(days)} days` : `${(days / 365.25).toFixed(1)} years`
}

/** Fast spins in hours, slow ones in days. The sign only means direction. */
export function formatRotation(hours: number): string {
  const length = Math.abs(hours)
  return length < 48 ? `${plain.format(length)} hours` : `${short.format(length / 24)} days`
}

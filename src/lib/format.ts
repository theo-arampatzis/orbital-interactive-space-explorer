import { PLANETS, type PlaceId, type Planet } from '../data/bodies'
import { dateFromDays } from './clock'
import type { Eclipse } from './eclipses'
import { LIGHT_KM_PER_SECOND } from './light'

const EARTH = PLANETS.find((planet) => planet.id === 'earth')!

const plain = new Intl.NumberFormat('en')
const short = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 })
const distance = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 })

export const formatNumber = (value: number) => plain.format(value)

/** A name inside a sentence: "the Moon", but "Mars". */
export const inSentence = ({ id, name }: { id: PlaceId; name: string }) =>
  id === 'sun' || id === 'earth' || id === 'moon' ? `the ${name}` : name

export const capitalised = (text: string) => text[0].toUpperCase() + text.slice(1)

/** How many times, for example "11.2" or "333,000". */
export const formatTimes = (value: number) => short.format(value)

/** For example "11.2 × Earth". Big round figures mean more next to a known one. */
export function comparedToEarth(
  value: number,
  figure: 'diameterKm' | 'massE24Kg' | 'distanceMillionKm',
): string {
  return `${short.format(value / EARTH[figure])} × Earth`
}

/** The closest and farthest a planet gets, for example "147.1 to 152.1". */
export function formatRange(planet: Planet): string {
  const stretch = planet.orbit.eccentricity[0]
  const ends = [1 - stretch, 1 + stretch].map((part) => planet.distanceMillionKm * part)
  return ends.map((km) => distance.format(km)).join(' to ')
}

/** For example "8 min 19 s" or "4 h 2 min". */
export function formatDuration(seconds: number): string {
  if (seconds < 10) return `${seconds.toFixed(1)} s`
  const s = Math.round(seconds)
  if (s < 60) return `${s} s`
  const min = Math.floor(s / 60)
  return min < 60 ? `${min} min ${s % 60} s` : `${Math.floor(min / 60)} h ${min % 60} min`
}

/** For example "352,000 km", "778.5 million km" or "25.9 billion km". */
export function formatKm(km: number): string {
  if (km >= 1e9) return `${distance.format(km / 1e9)} billion km`
  return km >= 1e6 ? `${distance.format(km / 1e6)} million km` : `${short.format(km)} km`
}

/** Slow ones in km per second, and fast ones next to light. */
export function formatSpeed(kmPerSecond: number): string {
  const part = kmPerSecond / LIGHT_KM_PER_SECOND
  if (part > 0.995) return 'the speed of light'
  if (part >= 0.01) return `${Math.round(part * 100)}% of the speed of light`
  return `${short.format(kmPerSecond)} km per second`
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

const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'UTC' })

/** For example "12 August 2026". */
export const formatDay = (days: number) => day.format(dateFromDays(days))

const shortDay = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

/** For example "12 Aug 2026", for lists. */
export const formatShortDay = (days: number) => shortDay.format(dateFromDays(days))

/** For example "17:46". */
export const formatTime = (days: number) => time.format(dateFromDays(days))

/** For example "65° N, 25° W". */
export function formatPlace(latitude: number, longitude: number): string {
  const ns = `${Math.abs(Math.round(latitude))}° ${latitude < 0 ? 'S' : 'N'}`
  return `${ns}, ${Math.abs(Math.round(longitude))}° ${longitude < 0 ? 'W' : 'E'}`
}

/** For example "Total solar eclipse". */
export function eclipseName({ kind, type }: Eclipse): string {
  return capitalised(`${type} ${kind} eclipse`)
}

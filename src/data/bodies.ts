import earth from '../assets/textures/earth.webp'
import jupiter from '../assets/textures/jupiter.webp'
import mars from '../assets/textures/mars.webp'
import mercury from '../assets/textures/mercury.webp'
import neptune from '../assets/textures/neptune.webp'
import saturnRing from '../assets/textures/saturn-ring.webp'
import saturn from '../assets/textures/saturn.webp'
import sun from '../assets/textures/sun.webp'
import uranus from '../assets/textures/uranus.webp'
import venus from '../assets/textures/venus.webp'

export type BodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'

interface Body {
  id: BodyId
  name: string
  kind: string
  diameterKm: number
  /** URL of the surface map wrapped around the sphere. */
  texture: string
  /** Colour of the orbit line and selection ring. A design choice, not data. */
  color: string
}

export interface Star extends Body {
  id: 'sun'
}

export interface Planet extends Body {
  id: Exclude<BodyId, 'sun'>
  distanceMillionKm: number
  /** Average distance from the Sun. 1 au is the Earth to Sun distance. */
  distanceAu: number
  orbitalPeriodDays: number
  /** Angle between the planet's spin axis and the upright of its orbit. */
  axialTiltDeg: number
  /** Where the planet sits around its orbit, on 1 January 2000. */
  longitudeDeg: number
  ring?: {
    texture: string
    innerRadiusKm: number
    outerRadiusKm: number
  }
}

// Sources
//   Diameter, distance in km, orbital period, axial tilt:
//     NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/
//   Distance in au, longitude (mean longitude at J2000):
//     JPL, https://ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1
//   Textures and ring radii: src/assets/textures/CREDITS.md

export const SUN: Star = {
  id: 'sun',
  name: 'Sun',
  kind: 'Star',
  diameterKm: 1_391_400,
  texture: sun,
  color: '#ffc46b',
}

export const PLANETS: Planet[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    kind: 'Rocky planet',
    diameterKm: 4_879,
    distanceMillionKm: 57.9,
    distanceAu: 0.387,
    orbitalPeriodDays: 88,
    axialTiltDeg: 0.034,
    longitudeDeg: 252.25,
    texture: mercury,
    color: '#a9a4a0',
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 'Rocky planet',
    diameterKm: 12_104,
    distanceMillionKm: 108.2,
    distanceAu: 0.723,
    orbitalPeriodDays: 224.7,
    axialTiltDeg: 177.4,
    longitudeDeg: 181.98,
    texture: venus,
    color: '#d9a45b',
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 'Rocky planet',
    diameterKm: 12_756,
    distanceMillionKm: 149.6,
    distanceAu: 1,
    orbitalPeriodDays: 365.2,
    axialTiltDeg: 23.4,
    longitudeDeg: 100.46,
    texture: earth,
    color: '#5fa3e0',
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 'Rocky planet',
    diameterKm: 6_792,
    distanceMillionKm: 228,
    distanceAu: 1.524,
    orbitalPeriodDays: 687,
    axialTiltDeg: 25.2,
    longitudeDeg: -4.55,
    texture: mars,
    color: '#d0693f',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 'Gas giant',
    diameterKm: 142_984,
    distanceMillionKm: 778.5,
    distanceAu: 5.203,
    orbitalPeriodDays: 4_331,
    axialTiltDeg: 3.1,
    longitudeDeg: 34.4,
    texture: jupiter,
    color: '#cfa27c',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kind: 'Gas giant',
    diameterKm: 120_536,
    distanceMillionKm: 1_432,
    distanceAu: 9.537,
    orbitalPeriodDays: 10_747,
    axialTiltDeg: 26.7,
    longitudeDeg: 49.95,
    texture: saturn,
    color: '#dcc894',
    ring: { texture: saturnRing, innerRadiusKm: 74_794, outerRadiusKm: 137_035 },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 'Ice giant',
    diameterKm: 51_118,
    distanceMillionKm: 2_867,
    distanceAu: 19.189,
    orbitalPeriodDays: 30_589,
    axialTiltDeg: 97.8,
    longitudeDeg: 313.24,
    texture: uranus,
    color: '#7fcbd6',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kind: 'Ice giant',
    diameterKm: 49_528,
    distanceMillionKm: 4_515,
    distanceAu: 30.07,
    orbitalPeriodDays: 59_800,
    axialTiltDeg: 28.3,
    longitudeDeg: -55.12,
    texture: neptune,
    color: '#5b7be0',
  },
]

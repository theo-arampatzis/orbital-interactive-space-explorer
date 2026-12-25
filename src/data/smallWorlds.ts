import ceres from '../assets/textures/ceres.webp'
import pluto from '../assets/textures/pluto.webp'
import vesta from '../assets/textures/vesta.webp'
import type { Axis } from './bodies'

export type SmallWorldId = 'ceres' | 'vesta' | 'psyche' | 'eros' | 'bennu' | 'apophis' | 'pluto'

/** An asteroid or dwarf planet. Where it is comes from saved/ovals.json. See lib/ovals.ts. */
export interface SmallWorld {
  id: SmallWorldId
  name: string
  kind: string
  /** Average width. */
  diameterKm: number
  /** Length, height and width, for those that are far from round. */
  shapeKm?: [number, number, number]
  distanceMillionKm: number
  orbitalPeriodDays: number
  /** Minus is backwards. */
  rotationPeriodHours: number
  /** Left out where it is not known well enough to draw. Then it stands upright. */
  axis?: Axis
  facts: string[]
  /** The surface map. Without one, a plain rock is drawn. */
  texture?: string
  color: string
}

// Sources
//   Size, distance, orbit and rotation:
//     NASA Asteroid Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/asteroidfact.html
//     NASA Pluto Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html
//     Psyche, Apophis: JPL Small-Body Database, https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html
//   Axes: the IAU report named in bodies.ts
//   Facts: NASA's page for each, such as https://science.nasa.gov/solar-system/asteroids/apophis/
//   Surface maps: src/assets/textures/CREDITS.md

/** From the largest asteroid to the smallest, then Pluto. */
export const SMALL_WORLDS: SmallWorld[] = [
  {
    id: 'ceres',
    name: 'Ceres',
    kind: 'Dwarf planet in the asteroid belt',
    diameterKm: 939,
    distanceMillionKm: 414,
    orbitalPeriodDays: 1680,
    rotationPeriodHours: 9.07,
    axis: { poleRaDeg: 291.418, poleDecDeg: 66.764, meridianDeg: 170.65, meridianDegPerDay: 952.1532 },
    facts: [
      'It is the largest thing in the asteroid belt, and holds about a third of the belt’s mass.',
      'Its bright spots are salt, left behind by salty water that came up from below.',
    ],
    texture: ceres,
    color: '#b3aca2',
  },
  {
    id: 'vesta',
    name: 'Vesta',
    kind: 'Asteroid',
    diameterKm: 525,
    shapeKm: [569, 453, 555],
    distanceMillionKm: 353.4,
    orbitalPeriodDays: 1325.8,
    rotationPeriodHours: 5.34,
    axis: { poleRaDeg: 309.031, poleDecDeg: 42.235, meridianDeg: 285.39, meridianDegPerDay: 1617.3329428 },
    facts: [
      'It is the brightest asteroid, and can sometimes be seen without a telescope.',
      'A crash at its south pole left a crater about 500 km wide. Some of the pieces have landed on the Earth.',
    ],
    texture: vesta,
    color: '#cfc4b0',
  },
  {
    id: 'psyche',
    name: 'Psyche',
    kind: 'Asteroid',
    diameterKm: 222,
    shapeKm: [278, 171, 238],
    distanceMillionKm: 437.7,
    orbitalPeriodDays: 1828,
    rotationPeriodHours: 4.2,
    facts: [
      'It may hold a lot of metal, and could be part of the core of a small planet that never finished.',
      'A NASA spacecraft with the same name is on its way, and is due there in 2029.',
    ],
    color: '#b0a294',
  },
  {
    id: 'eros',
    name: 'Eros',
    kind: 'Asteroid that comes near the Earth',
    diameterKm: 16.8,
    shapeKm: [34, 11, 11],
    distanceMillionKm: 218.1,
    orbitalPeriodDays: 643,
    rotationPeriodHours: 5.27,
    axis: { poleRaDeg: 11.35, poleDecDeg: 17.22, meridianDeg: 326.07, meridianDegPerDay: 1639.38864745 },
    facts: [
      'In 2001 the NEAR Shoemaker spacecraft made the first landing on an asteroid here.',
      'It was the first asteroid found that comes near the Earth, in 1898.',
    ],
    color: '#b8966f',
  },
  {
    id: 'bennu',
    name: 'Bennu',
    kind: 'Asteroid that comes near the Earth',
    diameterKm: 0.49,
    distanceMillionKm: 168.4,
    orbitalPeriodDays: 436.6,
    rotationPeriodHours: -4.3,
    axis: { poleRaDeg: 85.46, poleDecDeg: -60.37, meridianDeg: 0, meridianDegPerDay: 2011.1 },
    facts: [
      'It is a loose pile of rubble, held together only by its weak gravity.',
      'OSIRIS-REx brought pieces of it to the Earth in 2023. They hold salts and some building blocks of life.',
    ],
    color: '#8b8f96',
  },
  {
    id: 'apophis',
    name: 'Apophis',
    kind: 'Asteroid that comes near the Earth',
    diameterKm: 0.34,
    shapeKm: [0.45, 0.28, 0.32],
    distanceMillionKm: 138,
    orbitalPeriodDays: 323.6,
    rotationPeriodHours: 30.6,
    facts: [
      'On 13 April 2029 it passes about 32,000 km above the Earth, closer than some satellites. It will not hit.',
      'That pass bends its orbit, so its line here changes on that day.',
    ],
    color: '#c29a7a',
  },
  {
    id: 'pluto',
    name: 'Pluto',
    kind: 'Dwarf planet beyond Neptune',
    diameterKm: 2376,
    distanceMillionKm: 5869.7,
    orbitalPeriodDays: 90_560,
    rotationPeriodHours: -153.3,
    axis: { poleRaDeg: 132.993, poleDecDeg: -6.163, meridianDeg: 302.695, meridianDegPerDay: 56.3625225 },
    facts: [
      'It was called the ninth planet until 2006. It is smaller than our Moon.',
      'Its bright heart is a plain of frozen nitrogen. New Horizons is the only spacecraft that has been there.',
    ],
    texture: pluto,
    color: '#d3b594',
  },
]

const byId = new Map<string | null, SmallWorld>(SMALL_WORLDS.map((world) => [world.id, world]))
export const findSmallWorld = (id: string | null) => byId.get(id)

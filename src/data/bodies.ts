import callisto from '../assets/textures/callisto.webp'
import earth from '../assets/textures/earth.webp'
import europa from '../assets/textures/europa.webp'
import ganymede from '../assets/textures/ganymede.webp'
import io from '../assets/textures/io.webp'
import jupiter from '../assets/textures/jupiter.webp'
import mars from '../assets/textures/mars.webp'
import mercury from '../assets/textures/mercury.webp'
import moon from '../assets/textures/moon.webp'
import neptune from '../assets/textures/neptune.webp'
import saturnRing from '../assets/textures/saturn-ring.webp'
import saturn from '../assets/textures/saturn.webp'
import sun from '../assets/textures/sun.webp'
import titan from '../assets/textures/titan.webp'
import titania from '../assets/textures/titania.webp'
import triton from '../assets/textures/triton.webp'
import uranus from '../assets/textures/uranus.webp'
import venus from '../assets/textures/venus.webp'
import { findSmallWorld, type SmallWorld, type SmallWorldId } from './smallWorlds'
import { findCraft, type CraftId, type Spacecraft } from './spacecraft'

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'

export type MoonId =
  | 'moon'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'titan'
  | 'titania'
  | 'triton'

export type BodyId = 'sun' | PlanetId | MoonId

/** Anything you can visit. */
export type PlaceId = BodyId | SmallWorldId | CraftId
export type Place = Star | Planet | Moon | SmallWorld | Spacecraft

/** Which way a body's axis points, and how far round it has turned. */
export interface Axis {
  /** The sky position the north pole points at: right ascension and declination. */
  poleRaDeg: number
  poleDecDeg: number
  /** Where longitude 0 of the map is at noon on 1 January 2000. */
  meridianDeg: number
  /** How fast it turns. Minus is backwards. */
  meridianDegPerDay: number
}

/** A value at noon on 1 January 2000, and its change in a century of 36,525 days. */
export type Drifting = [value: number, perCentury: number]

/** The six numbers that describe an oval orbit and the place of a planet on it. */
export interface OrbitElements {
  /** Half of the oval's long side, which is also the average distance. 1 au is the Earth's. */
  semiMajorAxisAu: Drifting
  /** 0 is a circle. The closer to 1, the longer and thinner the oval. */
  eccentricity: Drifting
  /** How far the orbit is tilted from the Earth's. */
  inclinationDeg: Drifting
  /** Where the planet would be if it moved at a steady speed. */
  meanLongitudeDeg: Drifting
  /** The direction of the point closest to the Sun. */
  perihelionLongitudeDeg: Drifting
  /** The direction in which the planet crosses the plane of the Earth's orbit going up. */
  nodeLongitudeDeg: Drifting
}

/** The slow turn of a moon's whole orbit around a direction in the sky. */
export interface Swing {
  aroundRaDeg: number
  aroundDecDeg: number
  degPerCentury: number
  /** The day the moon's axis is given for. */
  fromDay: number
}

interface Body {
  id: BodyId
  name: string
  kind: string
  diameterKm: number
  /** Mass in units of 10^24 kg, a one followed by 24 zeros. */
  massE24Kg: number
  /**
   * One full turn, measured against the stars. NASA marks bodies that spin
   * backwards with a minus sign. For the text only: `axis` drives the 3D view.
   */
  rotationPeriodHours: number
  /** Short facts for the panel, one or two sentences each. */
  facts: string[]
  /** URL of the surface map wrapped around the sphere. */
  texture: string
  /** Colour of the orbit line and selection ring. A design choice, not data. */
  color: string
}

export interface Star extends Body {
  id: 'sun'
  axis: Axis
}

export interface Planet extends Body {
  id: PlanetId
  axis: Axis
  distanceMillionKm: number
  orbitalPeriodDays: number
  /** Angle between the planet's spin axis and the upright of its orbit. */
  axialTiltDeg: number
  knownMoons: number
  orbit: OrbitElements
  ring?: {
    texture: string
    innerRadiusKm: number
    outerRadiusKm: number
  }
  /** The glow of its air at the edge. The look is a design choice, not data. */
  air?: { color: string; strength: number }
}

export interface Moon extends Body {
  id: MoonId
  planetId: PlanetId
  /** Average distance from the middle of its planet. */
  distanceKm: number
  orbitalPeriodDays: number
  /**
   * The axis of the moon, which also gives its place: all of these moons always show their
   * planet the same side, so whichever way longitude 0 points, there is the planet. The
   * Earth's Moon has none here, because lib/moon.ts works out its place far more exactly.
   */
  axis: Axis | null
  /** Only Triton's orbit swings round fast enough to see. */
  swing?: Swing
}

// Sources
//   Diameter, mass, distance in km, orbital and rotation period, axial tilt:
//     NASA Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/
//     NASA Sun Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
//   Known moons (new ones are still being found, so check again now and then):
//     JPL, https://ssd.jpl.nasa.gov/sats/discovery.html, read December 2026
//   Facts:
//     NASA's page for each body, such as https://science.nasa.gov/mars/facts/,
//     or worked out from the figures in this file
//   Orbits:
//     JPL, https://ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1. The Earth's row is
//     the balance point of the Earth and Moon, which is inside the Earth.
//   Axes:
//     IAU Working Group on Cartographic Coordinates and Rotational Elements, in NASA's
//     https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc, without the
//     small wobbles. Mars is from the 2009 edition, whose figures work without them.
//   Moons:
//     Size and distance: JPL, https://ssd.jpl.nasa.gov/sats/phys_par/ and .../sats/elem/
//     Mass: worked out from the GM figures on the first of those pages
//     Axes: the directions are from the IAU report above. The turns, and all of Triton's figures, are
//     fitted to the places that JPL Horizons gives for 1960 to 2050, because the
//     IAU's turns put these moons 0.4 to 3.8 degrees to one side of there.
//   Textures and ring radii: src/assets/textures/CREDITS.md

export const SUN: Star = {
  id: 'sun',
  name: 'Sun',
  kind: 'Star',
  diameterKm: 1_391_400,
  massE24Kg: 1_988_400,
  rotationPeriodHours: 609.12,
  axis: {
    poleRaDeg: 286.13,
    poleDecDeg: 63.87,
    meridianDeg: 84.176,
    meridianDegPerDay: 14.1844,
  },
  facts: [
    'The Sun holds 99.8% of all the mass in the solar system.',
    'Its core is about 15 million °C. The surface you see is far cooler, at about 5,500 °C.',
  ],
  texture: sun,
  color: '#ffc46b',
}

export const PLANETS: Planet[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    kind: 'Rocky planet',
    diameterKm: 4_879,
    massE24Kg: 0.33,
    rotationPeriodHours: 1407.6,
    distanceMillionKm: 57.9,
    orbitalPeriodDays: 88,
    axialTiltDeg: 0.034,
    knownMoons: 0,
    axis: {
      poleRaDeg: 281.0103,
      poleDecDeg: 61.4155,
      meridianDeg: 329.5988,
      meridianDegPerDay: 6.1385108,
    },
    orbit: {
      semiMajorAxisAu: [0.38709927, 0.00000037],
      eccentricity: [0.20563593, 0.00001906],
      inclinationDeg: [7.00497902, -0.00594749],
      meanLongitudeDeg: [252.2503235, 149_472.67411175],
      perihelionLongitudeDeg: [77.45779628, 0.16047689],
      nodeLongitudeDeg: [48.33076593, -0.12534081],
    },
    facts: [
      'Days reach 430 °C and nights drop to −180 °C, because there is no thick air to hold the heat.',
      'From one sunrise to the next takes 176 Earth days, which is two of Mercury’s years.',
    ],
    texture: mercury,
    color: '#a9a4a0',
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 'Rocky planet',
    diameterKm: 12_104,
    massE24Kg: 4.87,
    rotationPeriodHours: -5832.5,
    distanceMillionKm: 108.2,
    orbitalPeriodDays: 224.7,
    axialTiltDeg: 177.4,
    air: { color: '#ffd9a0', strength: 0.7 },
    knownMoons: 0,
    axis: {
      poleRaDeg: 272.76,
      poleDecDeg: 67.16,
      meridianDeg: 160.2,
      meridianDegPerDay: -1.4813688,
    },
    orbit: {
      semiMajorAxisAu: [0.72333566, 0.0000039],
      eccentricity: [0.00677672, -0.00004107],
      inclinationDeg: [3.39467605, -0.0007889],
      meanLongitudeDeg: [181.9790995, 58_517.81538729],
      perihelionLongitudeDeg: [131.60246718, 0.00268329],
      nodeLongitudeDeg: [76.67984255, -0.27769418],
    },
    facts: [
      'It is the hottest planet, though Mercury is closer to the Sun. Its thick air traps heat, and the surface could melt lead.',
      'It spins backwards, and so slowly that one turn takes longer than its year.',
    ],
    texture: venus,
    color: '#d9a45b',
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 'Rocky planet',
    diameterKm: 12_756,
    massE24Kg: 5.97,
    rotationPeriodHours: 23.9,
    distanceMillionKm: 149.6,
    orbitalPeriodDays: 365.2,
    axialTiltDeg: 23.4,
    air: { color: '#6fb1ff', strength: 1 },
    knownMoons: 1,
    axis: {
      poleRaDeg: 0,
      poleDecDeg: 90,
      meridianDeg: 190.147,
      meridianDegPerDay: 360.9856235,
    },
    orbit: {
      semiMajorAxisAu: [1.00000261, 0.00000562],
      eccentricity: [0.01671123, -0.00004392],
      inclinationDeg: [-0.00001531, -0.01294668],
      meanLongitudeDeg: [100.46457166, 35_999.37244981],
      perihelionLongitudeDeg: [102.93768193, 0.32327364],
      nodeLongitudeDeg: [0, 0],
    },
    facts: [
      'It is the only place where we know life exists.',
      'Ocean covers about 71% of the surface. The tilt of the Earth’s axis is what causes the seasons.',
    ],
    texture: earth,
    color: '#5fa3e0',
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 'Rocky planet',
    diameterKm: 6_792,
    massE24Kg: 0.642,
    rotationPeriodHours: 24.6,
    distanceMillionKm: 228,
    orbitalPeriodDays: 687,
    axialTiltDeg: 25.2,
    air: { color: '#ffb48a', strength: 0.35 },
    knownMoons: 2,
    axis: {
      poleRaDeg: 317.68143,
      poleDecDeg: 52.8865,
      meridianDeg: 176.63,
      meridianDegPerDay: 350.89198226,
    },
    orbit: {
      semiMajorAxisAu: [1.52371034, 0.00001847],
      eccentricity: [0.0933941, 0.00007882],
      inclinationDeg: [1.84969142, -0.00813131],
      meanLongitudeDeg: [-4.55343205, 19_140.30268499],
      perihelionLongitudeDeg: [-23.94362959, 0.44441088],
      nodeLongitudeDeg: [49.55953891, -0.29257343],
    },
    facts: [
      'Olympus Mons is the largest volcano in the solar system, far taller than Mount Everest.',
      'It looks red because the iron in its rocks and dust has rusted. Dry river valleys show that water once flowed there.',
    ],
    texture: mars,
    color: '#d0693f',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 'Gas giant',
    diameterKm: 142_984,
    massE24Kg: 1_898,
    rotationPeriodHours: 9.9,
    distanceMillionKm: 778.5,
    orbitalPeriodDays: 4_331,
    axialTiltDeg: 3.1,
    knownMoons: 115,
    axis: {
      poleRaDeg: 268.0566,
      poleDecDeg: 64.4953,
      meridianDeg: 284.95,
      meridianDegPerDay: 870.536,
    },
    orbit: {
      semiMajorAxisAu: [5.202887, -0.00011607],
      eccentricity: [0.04838624, -0.00013253],
      inclinationDeg: [1.30439695, -0.00183714],
      meanLongitudeDeg: [34.39644051, 3034.74612775],
      perihelionLongitudeDeg: [14.72847983, 0.21252668],
      nodeLongitudeDeg: [100.47390909, 0.20469106],
    },
    facts: [
      'It has more than twice the mass of all the other planets put together.',
      'The Great Red Spot is a storm wider than the Earth. Jupiter also has the shortest day of any planet.',
    ],
    texture: jupiter,
    color: '#cfa27c',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kind: 'Gas giant',
    diameterKm: 120_536,
    massE24Kg: 568,
    rotationPeriodHours: 10.7,
    distanceMillionKm: 1_432,
    orbitalPeriodDays: 10_747,
    axialTiltDeg: 26.7,
    knownMoons: 293,
    axis: {
      poleRaDeg: 40.589,
      poleDecDeg: 83.537,
      meridianDeg: 38.9,
      meridianDegPerDay: 810.7939024,
    },
    orbit: {
      semiMajorAxisAu: [9.53667594, -0.0012506],
      eccentricity: [0.05386179, -0.00050991],
      inclinationDeg: [2.48599187, 0.00193609],
      meanLongitudeDeg: [49.95424423, 1222.49362201],
      perihelionLongitudeDeg: [92.59887831, -0.41897216],
      nodeLongitudeDeg: [113.66242448, -0.28867794],
    },
    facts: [
      'It is the only planet that is less dense than water.',
      'Its rings are billions of pieces of ice and rock. The main rings are typically only about 10 metres thick.',
    ],
    texture: saturn,
    color: '#dcc894',
    ring: { texture: saturnRing, innerRadiusKm: 74_794, outerRadiusKm: 137_035 },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 'Ice giant',
    diameterKm: 51_118,
    massE24Kg: 86.8,
    rotationPeriodHours: -17.2,
    distanceMillionKm: 2_867,
    orbitalPeriodDays: 30_589,
    axialTiltDeg: 97.8,
    knownMoons: 29,
    axis: {
      poleRaDeg: 257.311,
      poleDecDeg: -15.175,
      meridianDeg: 203.81,
      meridianDegPerDay: -501.1600928,
    },
    orbit: {
      semiMajorAxisAu: [19.18916464, -0.00196176],
      eccentricity: [0.04725744, -0.00004397],
      inclinationDeg: [0.77263783, -0.00242939],
      meanLongitudeDeg: [313.23810451, 428.48202785],
      perihelionLongitudeDeg: [170.9542763, 0.40805281],
      nodeLongitudeDeg: [74.01692503, 0.04240589],
    },
    facts: [
      'It lies on its side, perhaps after a collision with something the size of the Earth.',
      'Because of that tilt, each half of the planet gets a dark winter that lasts 21 years.',
    ],
    texture: uranus,
    color: '#7fcbd6',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kind: 'Ice giant',
    diameterKm: 49_528,
    massE24Kg: 102,
    rotationPeriodHours: 16.1,
    distanceMillionKm: 4_515,
    orbitalPeriodDays: 59_800,
    axialTiltDeg: 28.3,
    knownMoons: 16,
    axis: {
      poleRaDeg: 299.36,
      poleDecDeg: 43.46,
      meridianDeg: 249.978,
      meridianDegPerDay: 541.1397757,
    },
    orbit: {
      semiMajorAxisAu: [30.06992276, 0.00026291],
      eccentricity: [0.00859048, 0.00005105],
      inclinationDeg: [1.77004347, 0.00035372],
      meanLongitudeDeg: [-55.12002969, 218.45945325],
      perihelionLongitudeDeg: [44.96476227, -0.32241464],
      nodeLongitudeDeg: [131.78422574, -0.00508664],
    },
    facts: [
      'It has the strongest winds in the solar system.',
      'It was found in 1846 where mathematics said it should be. It finished its first orbit since then in 2011.',
    ],
    texture: neptune,
    color: '#5b7be0',
  },
]

/** The eight largest moons, in the order of their planets and their distance from them. */
export const MOONS: Moon[] = [
  {
    id: 'moon',
    planetId: 'earth',
    name: 'Moon',
    kind: 'Moon of the Earth',
    diameterKm: 3_474.8,
    massE24Kg: 0.07346,
    rotationPeriodHours: 655.7,
    distanceKm: 384_400,
    orbitalPeriodDays: 27.32,
    axis: null,
    facts: [
      'It is moving away from the Earth by about 3.8 cm a year.',
      'Twelve people have walked on it, all between 1969 and 1972.',
    ],
    texture: moon,
    color: '#b9b6b0',
  },
  {
    id: 'io',
    planetId: 'jupiter',
    name: 'Io',
    kind: 'Moon of Jupiter',
    diameterKm: 3_643,
    massE24Kg: 0.0893,
    rotationPeriodHours: 42.5,
    distanceKm: 421_800,
    orbitalPeriodDays: 1.769,
    axis: {
      poleRaDeg: 268.05,
      poleDecDeg: 64.5,
      meridianDeg: 199.953,
      meridianDegPerDay: 203.4889583,
    },
    facts: [
      'It has more active volcanoes than any other world we know, hundreds of them.',
      'Jupiter’s pull squeezes and stretches it, and that heats it from within.',
    ],
    texture: io,
    color: '#d8b04a',
  },
  {
    id: 'europa',
    planetId: 'jupiter',
    name: 'Europa',
    kind: 'Moon of Jupiter',
    diameterKm: 3_121.6,
    massE24Kg: 0.04799,
    rotationPeriodHours: 85.2,
    distanceKm: 671_100,
    orbitalPeriodDays: 3.551,
    axis: {
      poleRaDeg: 268.08,
      poleDecDeg: 64.51,
      meridianDeg: 34.484,
      meridianDegPerDay: 101.3747251,
    },
    facts: [
      'Under its ice there is probably a salty ocean, with about twice as much water as all the oceans of the Earth.',
      'That makes it one of the best places to look for life beyond the Earth.',
    ],
    texture: europa,
    color: '#c4c0b8',
  },
  {
    id: 'ganymede',
    planetId: 'jupiter',
    name: 'Ganymede',
    kind: 'Moon of Jupiter',
    diameterKm: 5_262.4,
    massE24Kg: 0.14815,
    rotationPeriodHours: 171.7,
    distanceKm: 1_070_400,
    orbitalPeriodDays: 7.155,
    axis: {
      poleRaDeg: 268.2,
      poleDecDeg: 64.57,
      meridianDeg: 41.656,
      meridianDegPerDay: 50.3176073,
    },
    facts: [
      'It is the largest moon in the solar system, wider than the planet Mercury.',
      'It is the only moon known to make its own magnetic field.',
    ],
    texture: ganymede,
    color: '#a59a88',
  },
  {
    id: 'callisto',
    planetId: 'jupiter',
    name: 'Callisto',
    kind: 'Moon of Jupiter',
    diameterKm: 4_820.6,
    massE24Kg: 0.10757,
    rotationPeriodHours: 400.6,
    distanceKm: 1_882_700,
    orbitalPeriodDays: 16.69,
    axis: {
      poleRaDeg: 268.72,
      poleDecDeg: 64.83,
      meridianDeg: 260.37,
      meridianDegPerDay: 21.5710727,
    },
    facts: [
      'It has more craters than almost any other world, because its surface has hardly changed in billions of years.',
      'It is almost as wide as Mercury, with only about a third of the mass.',
    ],
    texture: callisto,
    color: '#8f877c',
  },
  {
    id: 'titan',
    planetId: 'saturn',
    name: 'Titan',
    kind: 'Moon of Saturn',
    diameterKm: 5_149.5,
    massE24Kg: 0.13452,
    rotationPeriodHours: 382.8,
    distanceKm: 1_221_900,
    orbitalPeriodDays: 15.95,
    axis: {
      poleRaDeg: 39.4827,
      poleDecDeg: 83.4279,
      meridianDeg: 188.663,
      meridianDegPerDay: 22.5769754,
    },
    facts: [
      'It is the only moon with a thick atmosphere, and it has rivers and lakes of liquid methane.',
      'An orange haze hides the ground from our eyes. This map shows it in infrared light.',
    ],
    texture: titan,
    color: '#d9a860',
  },
  {
    id: 'titania',
    planetId: 'uranus',
    name: 'Titania',
    kind: 'Moon of Uranus',
    diameterKm: 1_577.8,
    massE24Kg: 0.0034,
    rotationPeriodHours: 208.9,
    distanceKm: 436_300,
    orbitalPeriodDays: 8.706,
    axis: {
      poleRaDeg: 257.43,
      poleDecDeg: -15.1,
      meridianDeg: 78.466,
      meridianDegPerDay: -41.3514151,
    },
    facts: [
      'It is the largest moon of Uranus, about half as wide as our Moon.',
      'Only Voyager 2 has visited, in 1986. It photographed the southern half, so the northern half of this map is a guess.',
    ],
    texture: titania,
    color: '#aaa5a0',
  },
  {
    id: 'triton',
    planetId: 'neptune',
    name: 'Triton',
    kind: 'Moon of Neptune',
    diameterKm: 2_705.2,
    massE24Kg: 0.0214,
    rotationPeriodHours: 141.0,
    distanceKm: 354_800,
    orbitalPeriodDays: 5.877,
    axis: {
      poleRaDeg: 304.4,
      poleDecDeg: 20.7,
      meridianDeg: 310.708,
      meridianDegPerDay: -61.2586976,
    },
    // Once in about 690 years around the axis of Neptune.
    swing: { aroundRaDeg: 299.36, aroundDecDeg: 43.46, degPerCentury: 52.5, fromDay: 9855 },
    facts: [
      'It is the only large moon that orbits backwards. Neptune probably captured it.',
      'Its surface is about −235 °C, and still it has geysers, which throw out nitrogen.',
    ],
    texture: triton,
    color: '#c3c4ae',
  },
]

const planetOfMoonId = new Map<PlaceId | null, PlanetId>(MOONS.map((moon) => [moon.id, moon.planetId]))

export const moonsOf = (planetId: PlaceId) => MOONS.filter((moon) => moon.planetId === planetId)

/** The Sun, planets and moons, from the Sun outwards, each planet followed by its moons. */
export const BODIES: (Star | Planet | Moon)[] = [
  SUN,
  ...PLANETS.flatMap((planet) => [planet, ...moonsOf(planet.id)]),
]

const bodyById = new Map<PlaceId | null, Star | Planet | Moon>(BODIES.map((body) => [body.id, body]))
export const findBody = (id: PlaceId | null) => bodyById.get(id)
export const findPlace = (id: PlaceId | null): Place | undefined =>
  findBody(id) ?? findSmallWorld(id) ?? findCraft(id)

/** The planet a body belongs to: a moon's planet, or otherwise the body itself. */
export function planetIdOf(id: PlaceId | null): PlaceId | null {
  return planetOfMoonId.get(id) ?? id
}

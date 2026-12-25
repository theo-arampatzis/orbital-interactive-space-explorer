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
  axis: Axis
  /** Short facts for the panel, one or two sentences each. */
  facts: string[]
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

/** Every body, from the Sun outwards. The order of the list on screen. */
export const BODIES: (Star | Planet)[] = [SUN, ...PLANETS]

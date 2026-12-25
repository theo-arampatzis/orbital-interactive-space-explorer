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
  /** Mass in units of 10^24 kg, a one followed by 24 zeros. */
  massE24Kg: number
  /**
   * One full turn, measured against the stars. NASA marks bodies that spin
   * backwards with a minus sign. For Venus and Uranus the axial tilt of more
   * than 90 degrees says the same thing, so a simulation must use only one.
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
}

export interface Planet extends Body {
  id: Exclude<BodyId, 'sun'>
  distanceMillionKm: number
  /** Average distance from the Sun. 1 au is the Earth to Sun distance. */
  distanceAu: number
  orbitalPeriodDays: number
  /** Angle between the planet's spin axis and the upright of its orbit. */
  axialTiltDeg: number
  knownMoons: number
  /** Where the planet sits around its orbit, at noon on 1 January 2000. */
  longitudeDeg: number
  /** How far it moves around its orbit in a century of 36,525 days. */
  longitudeRateDegPerCentury: number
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
//   Distance in au, longitude and its rate (mean longitude at J2000):
//     JPL, https://ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1
//   Textures and ring radii: src/assets/textures/CREDITS.md

export const SUN: Star = {
  id: 'sun',
  name: 'Sun',
  kind: 'Star',
  diameterKm: 1_391_400,
  massE24Kg: 1_988_400,
  rotationPeriodHours: 609.12,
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
    distanceAu: 0.387,
    orbitalPeriodDays: 88,
    axialTiltDeg: 0.034,
    knownMoons: 0,
    longitudeDeg: 252.25,
    longitudeRateDegPerCentury: 149_472.674,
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
    distanceAu: 0.723,
    orbitalPeriodDays: 224.7,
    axialTiltDeg: 177.4,
    knownMoons: 0,
    longitudeDeg: 181.98,
    longitudeRateDegPerCentury: 58_517.815,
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
    distanceAu: 1,
    orbitalPeriodDays: 365.2,
    axialTiltDeg: 23.4,
    knownMoons: 1,
    longitudeDeg: 100.46,
    longitudeRateDegPerCentury: 35_999.372,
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
    distanceAu: 1.524,
    orbitalPeriodDays: 687,
    axialTiltDeg: 25.2,
    knownMoons: 2,
    longitudeDeg: -4.55,
    longitudeRateDegPerCentury: 19_140.303,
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
    distanceAu: 5.203,
    orbitalPeriodDays: 4_331,
    axialTiltDeg: 3.1,
    knownMoons: 115,
    longitudeDeg: 34.4,
    longitudeRateDegPerCentury: 3_034.746,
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
    distanceAu: 9.537,
    orbitalPeriodDays: 10_747,
    axialTiltDeg: 26.7,
    knownMoons: 293,
    longitudeDeg: 49.95,
    longitudeRateDegPerCentury: 1_222.494,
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
    distanceAu: 19.189,
    orbitalPeriodDays: 30_589,
    axialTiltDeg: 97.8,
    knownMoons: 29,
    longitudeDeg: 313.24,
    longitudeRateDegPerCentury: 428.482,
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
    distanceAu: 30.07,
    orbitalPeriodDays: 59_800,
    axialTiltDeg: 28.3,
    knownMoons: 16,
    longitudeDeg: -55.12,
    longitudeRateDegPerCentury: 218.459,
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

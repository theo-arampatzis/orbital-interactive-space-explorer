import type { BodyId } from './bodies'
import type { SmallWorldId } from './smallWorlds'

export type CraftId =
  | 'voyager1'
  | 'voyager2'
  | 'newhorizons'
  | 'cassini'
  | 'juno'
  | 'parker'
  | 'osirisrex'
  | 'clipper'

export interface Moment {
  /** In UTC. Without a time of day it is noon. */
  date: string
  title: string
  /** The body it is close to at that moment. */
  at?: BodyId | SmallWorldId
}

export interface Spacecraft {
  id: CraftId
  name: string
  kind: string
  /** Its longest side in metres, with booms and solar panels. */
  sizeM: number
  /** Which parts to draw. The shapes are simple, and made in scene/CraftModel.tsx. */
  look: 'voyager' | 'dish' | 'juno' | 'parker' | 'wings'
  timeline: Moment[]
  /** Where it was before its launch, and where it is after its path ends. */
  endsAt?: BodyId | SmallWorldId
  /** What to say after that. */
  ending?: string
  /** The bodies it visits. Near these, the map moves it clear of the enlarged planet. */
  visits: (BodyId | SmallWorldId)[]
  /** Long stops at bodies so small that the way around them does not matter. */
  stays?: { at: SmallWorldId; from: string; to: string; km: number }[]
  /** How far from the Sun it gets while it is busy, for the view of the whole mission. */
  reachAu: number
  /** Simulated days per second that suit the whole mission. */
  replaySpeed: 10 | 100
  facts: string[]
  color: string
}

// Sources
//   Paths: JPL Horizons, saved in saved/tracks.json. See scripts/fetch-jpl.mjs.
//   Dates, sizes and facts: NASA's page for each mission,
//     https://science.nasa.gov/mission/voyager/, .../new-horizons/, .../cassini/, .../juno/,
//     .../parker-solar-probe/, .../osiris-rex/ and .../europa-clipper/
//   The state of each mission is that of December 2026.

export const SPACECRAFT: Spacecraft[] = [
  {
    id: 'voyager1',
    name: 'Voyager 1',
    kind: 'The farthest spacecraft',
    sizeM: 17,
    look: 'voyager',
    timeline: [
      { date: '1977-09-05T14:30', title: 'Launch', at: 'earth' },
      { date: '1979-03-05T12:05', title: 'Flies past Jupiter', at: 'jupiter' },
      { date: '1980-11-12T23:46', title: 'Flies past Saturn', at: 'saturn' },
      { date: '1990-02-14', title: 'Photographs the Earth as a pale blue dot' },
      { date: '2012-08-25', title: 'Enters the space between the stars' },
      { date: '2026-11-18T10:16', title: 'One light-day from the Earth' },
    ],
    visits: ['earth', 'jupiter', 'saturn'],
    reachAu: 45,
    replaySpeed: 100,
    facts: [
      'Nothing made by people is farther away. It will never come back.',
      'It carries a golden record with sounds and pictures of the Earth, in case somebody finds it.',
    ],
    color: '#7cc7ff',
  },
  {
    id: 'voyager2',
    name: 'Voyager 2',
    kind: 'Visitor of all four giant planets',
    sizeM: 17,
    look: 'voyager',
    timeline: [
      { date: '1977-08-20T16:00', title: 'Launch', at: 'earth' },
      { date: '1979-07-09T22:29', title: 'Flies past Jupiter', at: 'jupiter' },
      { date: '1981-08-26T03:24', title: 'Flies past Saturn', at: 'saturn' },
      { date: '1986-01-24T17:59', title: 'Flies past Uranus', at: 'uranus' },
      { date: '1989-08-25T03:56', title: 'Flies past Neptune', at: 'neptune' },
      { date: '2018-11-05', title: 'Enters the space between the stars' },
    ],
    visits: ['earth', 'jupiter', 'saturn', 'uranus', 'neptune'],
    reachAu: 45,
    replaySpeed: 100,
    facts: [
      'It is the only spacecraft that has been to Uranus and Neptune.',
      'Each planet bent its path towards the next one. The planets line up like that about once in 176 years.',
    ],
    color: '#9fe0b0',
  },
  {
    id: 'newhorizons',
    name: 'New Horizons',
    kind: 'First visitor of Pluto',
    sizeM: 2.7,
    look: 'dish',
    timeline: [
      { date: '2006-01-19T20:30', title: 'Launch', at: 'earth' },
      { date: '2007-02-28T05:43', title: 'Flies past Jupiter', at: 'jupiter' },
      { date: '2015-07-14T11:49', title: 'Flies past Pluto', at: 'pluto' },
      { date: '2019-01-01T05:33', title: 'Flies past Arrokoth, a small icy world' },
    ],
    visits: ['earth', 'jupiter', 'pluto'],
    reachAu: 40,
    replaySpeed: 100,
    facts: [
      'It needed nine and a half years to Pluto, and was near it for only a few hours.',
      'Arrokoth is the most distant thing that a spacecraft has seen up close. It is not drawn here.',
    ],
    color: '#ffb27a',
  },
  {
    id: 'cassini',
    name: 'Cassini',
    kind: 'Explorer of Saturn',
    sizeM: 11,
    look: 'dish',
    timeline: [
      { date: '1997-10-15T10:00', title: 'Launch', at: 'earth' },
      { date: '1998-04-26T13:45', title: 'Swings past Venus', at: 'venus' },
      { date: '1999-06-24T20:30', title: 'Swings past Venus again', at: 'venus' },
      { date: '1999-08-18T03:28', title: 'Swings past the Earth', at: 'earth' },
      { date: '2000-12-30T10:05', title: 'Flies past Jupiter', at: 'jupiter' },
      { date: '2004-07-01T03:00', title: 'Goes into orbit around Saturn', at: 'saturn' },
      { date: '2005-01-14T11:38', title: 'Its probe Huygens lands on Titan', at: 'saturn' },
      { date: '2017-09-15T10:30', title: 'Dives into Saturn', at: 'saturn' },
    ],
    endsAt: 'saturn',
    ending: 'Its mission ended on 15 September 2017. It burned up in the air of Saturn.',
    visits: ['earth', 'venus', 'jupiter', 'saturn'],
    reachAu: 10.5,
    replaySpeed: 100,
    facts: [
      'It found jets of water that shoot out of the icy moon Enceladus.',
      'When its fuel ran low, it was sent into Saturn, so that it could never crash into a moon that may have life.',
    ],
    color: '#ffd479',
  },
  {
    id: 'juno',
    name: 'Juno',
    kind: 'In orbit around Jupiter',
    sizeM: 20,
    look: 'juno',
    timeline: [
      { date: '2011-08-05T17:30', title: 'Launch', at: 'earth' },
      { date: '2013-10-09T19:21', title: 'Swings past the Earth', at: 'earth' },
      { date: '2016-07-05T03:00', title: 'Goes into orbit around Jupiter', at: 'jupiter' },
      { date: '2021-06-07T16:56', title: 'Flies past the moon Ganymede', at: 'jupiter' },
      { date: '2022-09-29T09:36', title: 'Flies past the moon Europa', at: 'jupiter' },
      { date: '2023-12-30T08:36', title: 'Flies past the moon Io', at: 'jupiter' },
    ],
    endsAt: 'jupiter',
    ending: 'JPL’s path for it ends here. Nobody has set a date for the end of the mission.',
    visits: ['earth', 'jupiter'],
    reachAu: 5.6,
    replaySpeed: 100,
    facts: [
      'It passes over both poles of Jupiter, very close, and then swings far out again.',
      'It runs on sunlight, though the Sun is 25 times weaker there than at the Earth.',
    ],
    color: '#f0a6c8',
  },
  {
    id: 'parker',
    name: 'Parker Solar Probe',
    kind: 'The closest to the Sun',
    sizeM: 3,
    look: 'parker',
    timeline: [
      { date: '2018-08-12T08:30', title: 'Launch', at: 'earth' },
      { date: '2018-10-03T08:44', title: 'Swings past Venus, the first of seven times', at: 'venus' },
      { date: '2018-11-06T03:28', title: 'First pass by the Sun' },
      { date: '2021-04-28', title: 'Flies through the Sun’s outer air for the first time' },
      { date: '2024-11-06', title: 'Swings past Venus for the last time', at: 'venus' },
      { date: '2024-12-24T11:53', title: 'Closest to the Sun, 6.1 million km above it' },
    ],
    endsAt: 'sun',
    ending: 'JPL’s path for it ends here.',
    visits: ['earth', 'venus'],
    reachAu: 1.05,
    replaySpeed: 10,
    facts: [
      'It is the fastest thing people have made, at about 690,000 km per hour near the Sun.',
      'Its shield gets as hot as about 1,000 °C, while the instruments behind it stay near room temperature.',
    ],
    color: '#ff8f6b',
  },
  {
    id: 'osirisrex',
    name: 'OSIRIS-REx',
    kind: 'Collector of asteroid dust',
    sizeM: 6.2,
    look: 'wings',
    timeline: [
      { date: '2016-09-09T00:00', title: 'Launch', at: 'earth' },
      { date: '2017-09-22T16:52', title: 'Swings past the Earth', at: 'earth' },
      { date: '2018-12-03T17:00', title: 'Arrives at Bennu', at: 'bennu' },
      { date: '2020-10-20T22:00', title: 'Collects a sample', at: 'bennu' },
      { date: '2021-05-10T20:00', title: 'Leaves Bennu', at: 'bennu' },
      { date: '2023-09-24T11:00', title: 'Drops the sample to the Earth', at: 'earth' },
      { date: '2029-04-13T22:00', title: 'Apophis, its next goal, passes the Earth' },
    ],
    endsAt: 'sun',
    ending: 'JPL’s path for it ends here.',
    visits: ['earth', 'bennu', 'apophis'],
    stays: [{ at: 'bennu', from: '2018-12-03T17:00', to: '2021-05-10T20:00', km: 2 }],
    reachAu: 1.4,
    replaySpeed: 10,
    facts: [
      'It brought about 120 grams of Bennu home, the most from any asteroid so far.',
      'It is still flying, with a new name: OSIRIS-APEX. It will meet Apophis in 2029.',
    ],
    color: '#c7b3ff',
  },
  {
    id: 'clipper',
    name: 'Europa Clipper',
    kind: 'On its way to Jupiter',
    sizeM: 30.5,
    look: 'wings',
    timeline: [
      { date: '2024-10-14T17:00', title: 'Launch', at: 'earth' },
      { date: '2025-03-01T17:57', title: 'Swings past Mars', at: 'mars' },
      { date: '2026-12-03T20:14', title: 'Swings past the Earth', at: 'earth' },
      { date: '2030-04-11', title: 'Goes into orbit around Jupiter, if all goes to plan', at: 'jupiter' },
    ],
    endsAt: 'jupiter',
    ending: 'JPL’s path for it ends here.',
    visits: ['earth', 'mars', 'jupiter'],
    reachAu: 5.6,
    replaySpeed: 10,
    facts: [
      'It will fly past Europa about 50 times, to find out if life could exist in the ocean under its ice.',
      'With its solar panels open it is longer than a basketball court.',
    ],
    color: '#8fd9e8',
  },
]

const byId = new Map<string | null, Spacecraft>(SPACECRAFT.map((craft) => [craft.id, craft]))
export const findCraft = (id: string | null) => byId.get(id)

// Asks NASA JPL where the spacecraft and asteroids are, and saves the answers in src/data/saved/.
// Run it by hand when you want newer figures:
//
//   node scripts/fetch-jpl.mjs
//
// It takes about ten minutes, because JPL allows one question at a time. JPL's rules do not allow a website to
// ask these services from the page, so the app uses the saved files. https://ssd-api.jpl.nasa.gov/doc/
//
// Every answer is kept in .cache/jpl, so a second run asks only what is new. Delete it to ask again.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api'
const SMALL_BODIES = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api'
const KM_PER_AU = 149_597_870.7
/** Noon on 1 January 2000, as a day number of astronomers and as a moment for computers. */
const EPOCH_JD = 2_451_545
const EPOCH_MS = Date.UTC(2000, 0, 1, 12)
/** JPL's time runs ahead of the clocks. The gap was 49 seconds in 1977 and is 69 today. */
const AHEAD_DAYS = 69 / 86_400

const cache = new URL('../.cache/jpl/', import.meta.url)
mkdirSync(cache, { recursive: true })

const toDays = (date) => (Date.parse(date.includes('T') ? `${date}Z` : `${date}T00:00Z`) - EPOCH_MS) / 86_400_000
/** In JPL's time, to the minute. */
const toDate = (days) => new Date(EPOCH_MS + (days + AHEAD_DAYS) * 86_400_000).toISOString().slice(0, 16).replace('T', ' ')
const length = ([x, y, z]) => Math.hypot(x, y, z)

/** One question at a time, with a short rest after each. */
async function ask(address, question, isAnswer) {
  const url = `${address}?${new URLSearchParams(question)}`
  const file = new URL(createHash('sha1').update(url).digest('hex'), cache)
  if (existsSync(file)) return readFileSync(file, 'utf8')
  const answer = await fetch(url, { headers: { 'User-Agent': 'planetarium-data-script/1.0' } })
  const text = await answer.text()
  // Horizons also says that something is wrong in an ordinary answer.
  if (!answer.ok || !text.includes(isAnswer)) throw new Error(`${answer.status} from ${url}\n${text.slice(0, 1500)}`)
  writeFileSync(file, text)
  await new Promise((resolve) => setTimeout(resolve, 500))
  return text
}

async function askHorizons(question) {
  const quoted = Object.entries(question).map(([name, value]) => [name, `'${value}'`])
  const text = await ask(HORIZONS, {
    format: 'text',
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    CSV_FORMAT: 'YES',
    REF_PLANE: 'ECLIPTIC',
    ...Object.fromEntries(quoted),
  }, '$$EOE')
  const table = text.split('$$SOE')[1].split('$$EOE')[0]
  return table.trim().split('\n').map((line) => line.split(',').map((cell) => cell.trim()))
}

/** Places in km and speeds in km per day, from the middle of a body. A table for each year or so. */
async function askPath(craft, centre, from, to, minutes) {
  const samples = []
  const piece = Math.min(60_000 * (minutes / 1440), 12_000)
  for (let start = from; start < to; start += piece) {
    const stop = Math.min(to, start + piece)
    if (stop - start < (2 * minutes) / 1440) break
    const rows = await askHorizons({
      COMMAND: craft,
      EPHEM_TYPE: 'VECTORS',
      CENTER: `500@${centre}`,
      START_TIME: toDate(start),
      STOP_TIME: toDate(stop),
      STEP_SIZE: `${minutes} m`,
      VEC_TABLE: '2',
      OUT_UNITS: 'KM-D',
    })
    for (const [day, , ...numbers] of rows) {
      const days = Number(day) - EPOCH_JD - AHEAD_DAYS
      if (samples.length && days <= samples.at(-1).days) continue
      const [x, y, z, vx, vy, vz] = numbers.map(Number)
      samples.push({ days, place: [x, y, z], speed: [vx, vy, vz] })
    }
  }
  return samples
}

const base64 = (numbers) => Buffer.from(Float32Array.from(numbers).buffer).toString('base64')

function save(name, value) {
  const text = JSON.stringify(value)
  writeFileSync(new URL(`../src/data/saved/${name}`, import.meta.url), `${text}\n`)
  console.log(`${name}: ${Math.round(text.length / 1024)} KB`)
}

// ---- Spacecraft -------------------------------------------------------------------------------

/**
 * Nearer than this to a planet it visits, in km, a path is measured from the planet and not from the
 * Sun. The app's own planets are off by up to a few thousandths of their distance. This way a craft
 * still passes them exactly as closely as it did.
 */
const PLANETS = {
  venus: { centre: '299', zone: 3e6 },
  earth: { centre: '399', zone: 3e6 },
  mars: { centre: '499', zone: 3e6 },
  jupiter: { centre: '599', zone: 6e7 },
  saturn: { centre: '699', zone: 6e7 },
  uranus: { centre: '799', zone: 6e7 },
  neptune: { centre: '899', zone: 6e7 },
  pluto: { centre: '999', zone: 3e7 },
}

/** JPL's number for each craft, the dates of its path, and how often to ask far from any planet. */
const CRAFT = {
  voyager1: { number: '-31', from: '1977-09-05T14:00', to: '2050-01-01', hours: 48, near: ['earth', 'jupiter', 'saturn'] },
  voyager2: { number: '-32', from: '1977-08-20T15:40', to: '2050-01-01', hours: 48, near: ['earth', 'jupiter', 'saturn', 'uranus', 'neptune'] },
  newhorizons: { number: '-98', from: '2006-01-19T20:00', to: '2049-12-01', hours: 48, near: ['earth', 'jupiter', 'pluto'] },
  cassini: { number: '-82', from: '1997-10-15T09:30', to: '2017-09-15T10:30', hours: 12, near: ['earth', 'venus', 'jupiter', 'saturn'] },
  juno: { number: '-61', from: '2011-08-05T17:25', to: '2028-09-01', hours: 12, near: ['earth', 'jupiter'] },
  parker: { number: '-96', from: '2018-08-12T08:20', to: '2029-12-30', hours: 3, near: ['earth', 'venus'] },
  osirisrex: { number: '-64', from: '2016-09-08T23:10', to: '2030-03-01', hours: 12, near: ['earth'] },
  clipper: { number: '-159', from: '2024-10-14T16:20', to: '2034-09-01', hours: 12, near: ['earth', 'mars', 'jupiter'] },
}

/** The curve that lib/tracks.ts draws between two samples. */
function between(a, b, days) {
  const span = b.days - a.days
  const part = (days - a.days) / span
  const back = 1 - part
  return a.place.map(
    (_, i) =>
      (1 + 2 * part) * back ** 2 * a.place[i] +
      part * back ** 2 * span * a.speed[i] +
      part ** 2 * (3 - 2 * part) * b.place[i] -
      part ** 2 * back * span * b.speed[i],
  )
}

/** Leaves out every sample that the curve through its neighbours gets right without it. */
function thin(samples, allowed) {
  const kept = [samples[0]]
  let start = 0
  while (start < samples.length - 1) {
    const fits = (end) => {
      const step = Math.max(1, Math.floor((end - start) / 400))
      for (let i = start + 1; i < end; i += step) {
        const curve = between(samples[start], samples[end], samples[i].days)
        const gap = length(curve.map((v, axis) => v - samples[i].place[axis]))
        if (gap > allowed(length(samples[i].place))) return false
      }
      return true
    }
    let reach = 1
    while (start + reach * 2 < samples.length && fits(start + reach * 2)) reach *= 2
    let end = Math.min(start + reach, samples.length - 1)
    for (let step = reach; step >= 1; step = Math.floor(step / 2)) {
      if (end + step < samples.length && fits(end + step)) end += step
    }
    kept.push(samples[end])
    start = end
  }
  return kept
}

function leg(around, samples) {
  const sun = around === 'sun'
  const unit = sun ? KM_PER_AU : 1e6
  const kept = thin(samples, sun ? (away) => away * 5e-5 : (away) => Math.max(away * 0.003, 100))
  console.log(`  ${around}: ${toDate(samples[0].days)} to ${toDate(samples.at(-1).days)}, ${kept.length} of ${samples.length}`)
  const from = samples[0].days
  // Whole minutes, because the short numbers in the file would round a date to about a minute.
  const minutes = (days) => Math.round((days - from) * 1440)
  return {
    around,
    from,
    data: base64(kept.flatMap(({ days, place, speed }) => [minutes(days), ...[...place, ...speed].map((v) => v / unit)])),
  }
}

async function trackOf({ number, from, to, hours, near }) {
  const [first, last] = [toDays(from), toDays(to)]
  // A rough look first: when is it near which planet?
  const visits = []
  for (const planet of near) {
    const { centre, zone } = PLANETS[planet]
    const rough = await askPath(number, centre, first, last, 720)
    let visit = null
    for (const { days, place } of rough) {
      if (length(place) > zone) visit = null
      else if (visit) visit.to = days
      else visits.push((visit = { planet, from: days, to: days }))
    }
  }
  visits.sort((a, b) => a.from - b.from)
  // The rough look can stop up to half a day before the end.
  const final = visits.at(-1)
  if (last - final.to < 1) final.to = last

  const legs = []
  let at = first
  const cruiseTo = async (end) => {
    // One step longer, so that no time is left out before the next part.
    const stop = Math.min(last, end + hours / 24)
    if (end - at > 1) legs.push(leg('sun', await askPath(number, '10', at, stop, hours * 60)))
  }
  for (const visit of visits) {
    if (visit.to - visit.from < 1) continue
    await cruiseTo(visit.from)
    // An orbit of many years is asked less finely than a pass of a few days.
    const minutes = visit.to - visit.from > 400 ? 30 : 10
    legs.push(leg(visit.planet, await askPath(number, PLANETS[visit.planet].centre, visit.from, visit.to, minutes)))
    at = visit.to
  }
  await cruiseTo(last)
  return legs
}

const tracks = {}
for (const [id, craft] of Object.entries(CRAFT)) {
  console.log(id)
  tracks[id] = await trackOf(craft)
}
save('tracks.json', tracks)

// ---- Asteroids and Pluto ----------------------------------------------------------------------

const SMALL_WORLDS = {
  ceres: '1;',
  vesta: '4;',
  psyche: '16;',
  eros: '433;',
  bennu: '101955;',
  apophis: '99942;',
  pluto: '999',
}
const every4Years = Array.from({ length: 26 }, (_, i) => toDays(`${1950 + 4 * i}-01-01`))
// The Earth pulls at these two each time they come near, so they need more.
const everyYear = Array.from({ length: 101 }, (_, i) => toDays(`${1950 + i}-01-01`))
// It bends the orbit of Apophis on 13 April 2029. One oval is for just before, one for after.
const bend = ['2029-03-14', '2029-05-13'].map(toDays)
const DAYS = {
  bennu: everyYear,
  apophis: [...everyYear.filter((day) => day < bend[0]), ...bend, ...everyYear.filter((day) => day > bend[1])],
}

const ovals = {}
for (const [id, number] of Object.entries(SMALL_WORLDS)) {
  const days = DAYS[id] ?? every4Years
  const rows = []
  // JPL answers for 80 days at most, and leaves out the rest without a word.
  for (let i = 0; i < days.length; i += 50) {
    const part = days.slice(i, i + 50)
    const answer = await askHorizons({
      COMMAND: number,
      EPHEM_TYPE: 'ELEMENTS',
      CENTER: '500@10',
      TLIST: part.map((day) => day + EPOCH_JD).join(' '),
      OUT_UNITS: 'AU-D',
    })
    if (answer.length !== part.length) throw new Error(`${id}: ${answer.length} of ${part.length} days`)
    rows.push(...answer)
  }
  // The columns: day, date, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR.
  ovals[id] = rows.map((cells) => {
    const [EC, , IN, OM, W, , , MA, , A] = cells.slice(2).map(Number)
    const day = Number(cells[0]) - EPOCH_JD - AHEAD_DAYS
    return [day, A, EC, IN, OM, W, MA].map((v) => Number(v.toFixed(7)))
  })
}
save('ovals.json', ovals)

// ---- The belt ---------------------------------------------------------------------------------

/** The largest asteroids in the belt, and of the Trojans, which share the orbit of Jupiter. */
const GROUPS = [
  { classes: 'IMB,MBA,OMB', count: 1600 },
  { classes: 'TJN', count: 400 },
]
/** All of them are saved for this day, so that the app can move them with one clock. */
const BELT_DAY = toDays('2026-07-01')

const belt = []
for (const { classes, count } of GROUPS) {
  const { data } = JSON.parse(
    await ask(SMALL_BODIES, {
      fields: 'pdes,a,e,i,om,w,ma,epoch',
      'sb-kind': 'a',
      'sb-ns': 'n',
      'sb-class': classes,
      sort: 'H',
      limit: count,
    }, '"data"'),
  )
  const drawnAlready = new Set(['1', '4', '16'])
  for (const [name, ...cells] of data) {
    if (drawnAlready.has(name)) continue
    const [a, e, i, node, closest, place, epoch] = cells.map(Number)
    const perDay = 0.9856076686 / a ** 1.5
    const now = (place + perDay * (BELT_DAY - (epoch - EPOCH_JD))) % 360
    belt.push(a, e, ...[i, node, closest, now].map((angle) => (angle * Math.PI) / 180))
  }
}
save('belt.json', { day: BELT_DAY, count: belt.length / 6, data: base64(belt) })

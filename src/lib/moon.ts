import { MathUtils, Vector3 } from 'three'
import { toScene } from './orbit'

// Where our Moon is. An oval alone is not good enough here: the Sun pulls the Moon off it by
// more than twice the Moon's own width, which would move every eclipse by hours. So this
// starts from an average place and adds a list of corrections, each a wave with its own
// rhythm. The figures are the largest from Jean Meeus, Astronomical Algorithms, 2nd edition,
// chapter 47, which has about 120. Eclipse dates in eclipses.test.ts check the result.

/** The multiples of the four angles D, M, N and F below, then the size of the wave. */
type Wave = [d: number, m: number, n: number, f: number, size: number]

/** Along the Earth's orbit, in millionths of a degree. */
const LONGITUDE: Wave[] = [
  [0, 0, 1, 0, 6_288_774],
  [2, 0, -1, 0, 1_274_027],
  [2, 0, 0, 0, 658_314],
  [0, 0, 2, 0, 213_618],
  [0, 1, 0, 0, -185_116],
  [0, 0, 0, 2, -114_332],
  [2, 0, -2, 0, 58_793],
  [2, -1, -1, 0, 57_066],
  [2, 0, 1, 0, 53_322],
  [2, -1, 0, 0, 45_758],
  [0, 1, -1, 0, -40_923],
  [1, 0, 0, 0, -34_720],
  [0, 1, 1, 0, -30_383],
  [2, 0, 0, -2, 15_327],
  [0, 0, 1, 2, -12_528],
  [0, 0, 1, -2, 10_980],
  [4, 0, -1, 0, 10_675],
  [0, 0, 3, 0, 10_034],
  [4, 0, -2, 0, 8_548],
  [2, 1, -1, 0, -7_888],
  [2, 1, 0, 0, -6_766],
  [1, 0, -1, 0, -5_163],
  [1, 1, 0, 0, 4_987],
  [2, -1, 1, 0, 4_036],
  [2, 0, 2, 0, 3_994],
  [4, 0, 0, 0, 3_861],
  [2, 0, -3, 0, 3_665],
  [0, 1, -2, 0, -2_689],
  [2, 0, -1, 2, -2_602],
  [2, -1, -2, 0, 2_390],
  [1, 0, 1, 0, -2_348],
  [2, -2, 0, 0, 2_236],
  [0, 1, 2, 0, -2_120],
  [0, 2, 0, 0, -2_069],
  [2, -2, -1, 0, 2_048],
]

/** Above or below the Earth's orbit, in millionths of a degree. */
const LATITUDE: Wave[] = [
  [0, 0, 0, 1, 5_128_122],
  [0, 0, 1, 1, 280_602],
  [0, 0, 1, -1, 277_693],
  [2, 0, 0, -1, 173_237],
  [2, 0, -1, 1, 55_413],
  [2, 0, -1, -1, 46_271],
  [2, 0, 0, 1, 32_573],
  [0, 0, 2, 1, 17_198],
  [2, 0, 1, -1, 9_266],
  [0, 0, 2, -1, 8_822],
  [2, -1, 0, -1, 8_216],
  [2, 0, -2, -1, 4_324],
  [2, 0, 1, 1, 4_200],
  [2, 1, 0, -1, -3_359],
  [2, -1, -1, 1, 2_463],
  [2, -1, 0, 1, 2_211],
  [2, -1, -1, -1, 2_065],
  [0, 1, -1, -1, -1_870],
  [4, 0, -1, -1, 1_828],
  [0, 1, 0, 1, -1_794],
  [0, 0, 0, 3, -1_749],
  [0, 1, -1, 1, -1_565],
  [1, 0, 0, 1, -1_491],
  [0, 1, 1, 1, -1_475],
  [0, 1, 1, -1, -1_410],
  [0, 1, 0, -1, -1_344],
  [1, 0, 0, -1, -1_335],
  [0, 0, 3, 1, 1_107],
  [4, 0, 0, -1, 1_021],
]

/** Distance, in metres. */
const DISTANCE: Wave[] = [
  [0, 0, 1, 0, -20_905_355],
  [2, 0, -1, 0, -3_699_111],
  [2, 0, 0, 0, -2_955_968],
  [0, 0, 2, 0, -569_925],
  [2, 0, -2, 0, 246_158],
  [2, -1, 0, 0, -204_586],
  [2, 0, 1, 0, -170_733],
  [2, -1, -1, 0, -152_138],
  [0, 1, -1, 0, -129_620],
  [1, 0, 0, 0, 108_743],
  [0, 1, 1, 0, 104_755],
  [0, 0, 1, -2, 79_661],
  [0, 1, 0, 0, 48_888],
  [4, 0, -1, 0, -34_782],
  [2, 1, 0, 0, 30_824],
  [2, 1, -1, 0, 24_208],
  [0, 0, 3, 0, -23_210],
  [4, 0, -2, 0, -21_636],
]

const AVERAGE_DISTANCE_KM = 385_000.56

/**
 * Adds up waves. `cosine` picks the shape. The Moon's place is needed in every frame, so this
 * is a plain loop, which leaves nothing behind for the browser to clean up.
 */
function sum(waves: Wave[], cosine: boolean, d: number, m: number, n: number, f: number): number {
  let total = 0
  for (let i = 0; i < waves.length; i++) {
    const wave = waves[i]
    const angle = wave[0] * d + wave[1] * m + wave[2] * n + wave[3] * f
    total += wave[4] * (cosine ? Math.cos(angle) : Math.sin(angle))
  }
  return total
}

/** An angle that grows steadily, `t` centuries after noon on 1 January 2000. In radians. */
const steadyAngle = (start: number, perCentury: number, t: number) =>
  MathUtils.degToRad((start + perCentury * t) % 360)

/**
 * From the Earth's middle to the Moon's, in km and in scene directions. `days` is counted
 * in steady time, see `steadyDays` in lib/clock.ts.
 */
export function moonVector(days: number, result = new Vector3()): Vector3 {
  const t = days / 36_525
  /** The Moon's average place, and how far that is from the Sun's average place. */
  const average = steadyAngle(218.3164477, 481_267.88123421, t)
  const d = steadyAngle(297.8501921, 445_267.1114034, t)
  /** How far the Earth, and then the Moon, is past the closest point of its orbit. */
  const m = steadyAngle(357.5291092, 35_999.0502909, t)
  const n = steadyAngle(134.9633964, 477_198.8675055, t)
  /** How far the Moon is past the place where it crosses the Earth's orbit going up. */
  const f = steadyAngle(93.272095, 483_202.0175233, t)

  // The book measures from the direction of the spring equinox, which slowly turns. The rest
  // of the app measures from where that was on 1 January 2000, so take the turn off again.
  const turned = steadyAngle(0, 1.396971, t)
  const longitude = average + MathUtils.degToRad(sum(LONGITUDE, false, d, m, n, f) / 1e6) - turned
  const latitude = MathUtils.degToRad(sum(LATITUDE, false, d, m, n, f) / 1e6)
  const distance = AVERAGE_DISTANCE_KM + sum(DISTANCE, true, d, m, n, f) / 1000

  return toScene(
    distance * Math.cos(latitude) * Math.cos(longitude),
    distance * Math.cos(latitude) * Math.sin(longitude),
    distance * Math.sin(latitude),
    result,
  )
}

/** The upright of the Moon's orbit. It swings round once in 18.6 years. */
export function moonOrbitPole(days: number, result = new Vector3()): Vector3 {
  const node = MathUtils.degToRad((125.04 - (1934.136 * days) / 36_525) % 360)
  const tilt = MathUtils.degToRad(5.145)
  return toScene(
    Math.sin(tilt) * Math.sin(node),
    -Math.sin(tilt) * Math.cos(node),
    Math.cos(tilt),
    result,
  )
}

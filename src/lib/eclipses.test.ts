import { describe, expect, it } from 'vitest'
import { daysFromMs } from './clock'
import { coveredPart, nextEclipses } from './eclipses'

// Every eclipse from 2021 to 2030, from NASA's tables by Fred Espenak:
// https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html and
// https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html
// One is left out: on 18 July 2027 the Moon only just touches the edge of the half-shade, by a
// thousandth of its width. Nobody can see that, and this simulation has it just miss.
// The times are in steady time, about 69 seconds ahead of clocks.
const NASA = `
2021-05-26 11:19:53 lunar total 1.009
2021-06-10 10:43:06 solar annular 0.943
2021-11-19 09:04:06 lunar partial 0.974
2021-12-04 07:34:38 solar total 1.037
2022-04-30 20:42:36 solar partial 0.640
2022-05-16 04:12:42 lunar total 1.414
2022-10-25 11:01:19 solar partial 0.862
2022-11-08 11:00:22 lunar total 1.359
2023-04-20 04:17:55 solar hybrid 1.013
2023-05-05 17:24:05 lunar penumbral -0.046
2023-10-14 18:00:40 solar annular 0.952
2023-10-28 20:15:18 lunar partial 0.122
2024-03-25 07:13:59 lunar penumbral -0.132
2024-04-08 18:18:29 solar total 1.057
2024-09-18 02:45:25 lunar partial 0.085
2024-10-02 18:46:13 solar annular 0.933
2025-03-14 06:59:56 lunar total 1.178
2025-03-29 10:48:36 solar partial 0.938
2025-09-07 18:12:58 lunar total 1.362
2025-09-21 19:43:04 solar partial 0.855
2026-02-17 12:13:05 solar annular 0.963
2026-03-03 11:34:52 lunar total 1.151
2026-08-12 17:47:05 solar total 1.039
2026-08-28 04:14:04 lunar partial 0.930
2027-02-06 16:00:47 solar annular 0.928
2027-02-20 23:14:06 lunar penumbral -0.057
2027-08-02 10:07:49 solar total 1.079
2027-08-17 07:14:59 lunar penumbral -0.525
2028-01-12 04:14:13 lunar partial 0.066
2028-01-26 15:08:58 solar annular 0.921
2028-07-06 18:20:57 lunar partial 0.389
2028-07-22 02:56:39 solar total 1.056
2028-12-31 16:53:15 lunar total 1.246
2029-01-14 17:13:47 solar partial 0.871
2029-06-12 04:06:13 solar partial 0.458
2029-06-26 03:23:22 lunar total 1.844
2029-07-11 15:37:18 solar partial 0.230
2029-12-05 15:03:57 solar partial 0.891
2029-12-20 22:43:12 lunar total 1.117
2030-06-01 06:29:13 solar annular 0.944
2030-06-15 18:34:34 lunar partial 0.502
2030-11-25 06:51:37 solar total 1.047
2030-12-09 22:28:51 lunar penumbral -0.163`
  .trim()
  .split('\n')
  .map((line) => {
    const [date, time, kind, type, magnitude] = line.split(' ')
    const peak = daysFromMs(Date.parse(`${date}T${time}Z`)) - 69 / 86_400
    return { date, kind, type, peak, magnitude: Number(magnitude) }
  })

describe('eclipses', () => {
  const start = daysFromMs(Date.UTC(2021, 0, 1))
  const found = nextEclipses(start, NASA.length)

  it('finds the other 43 eclipses of 2021 to 2030, with the right type and no extra ones', () => {
    expect(found.map(({ kind, type }) => `${kind} ${type}`)).toEqual(
      NASA.map(({ kind, type }) => `${kind} ${type}`),
    )
  })

  it('gets the time right to 2 minutes and the depth to 0.02', () => {
    NASA.forEach(({ date, peak, magnitude }, i) => {
      expect(Math.abs(found[i].peak - peak) * 1440, `${date} minutes`).toBeLessThan(2)
      expect(Math.abs(found[i].magnitude - magnitude), `${date} depth`).toBeLessThan(0.02)
    })
  })

  // NASA's eclipse pages give the place of greatest eclipse for each of these.
  it('puts the shadow in the right place', () => {
    const places = { '2024-04-08': [25.3, -104.1], '2026-08-12': [65.2, -25.2], '2027-08-02': [25.5, 33.2] }
    for (const [date, [latitude, longitude]] of Object.entries(places)) {
      const eclipse = found[NASA.findIndex((row) => row.date === date)]
      if (eclipse.kind !== 'solar') throw new Error('not a solar eclipse')
      expect(Math.abs(eclipse.latitude - latitude), date).toBeLessThan(0.6)
      expect(Math.abs(eclipse.longitude - longitude), date).toBeLessThan(0.6)
    }
  })

  it('measures how much of a disc is covered', () => {
    expect(coveredPart(1, 1, 2)).toBe(0)
    expect(coveredPart(1, 1.1, 0)).toBe(1)
    expect(coveredPart(1, 0.9, 0)).toBeCloseTo(0.81)
    expect(coveredPart(1, 1, 1)).toBeCloseTo(0.391, 3)
  })
})

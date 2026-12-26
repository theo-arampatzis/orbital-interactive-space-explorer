# Orbital, interactive space explorer

An interactive 3D view of the Sun, its eight planets, their largest moons, asteroids and spacecraft, in the style of a
scientific instrument. Built with React, TypeScript, Three.js (through React
Three Fiber), Zustand and Vite.

**[Open the live site](https://theo-arampatzis.github.io/orbital-interactive-space-explorer/)**. It updates by
itself after each merge into `main` ([how](.github/workflows/publish.yml)).

[![The whole solar system, with every planet on its orbit](docs/images/whole-system.jpg)](https://theo-arampatzis.github.io/orbital-interactive-space-explorer/)

![Saturn with its rings, and its facts beside it](docs/images/saturn-and-facts.jpg)

| | |
|---|---|
| ![Voyager 2 flying past Saturn, with the timeline of its mission](docs/images/spacecraft.jpg) **Spacecraft**, with every step of their missions | ![The asteroid belt between Mars and Jupiter, and the orbit of Pluto](docs/images/asteroids.jpg) **Asteroids** and Pluto |
| ![The total solar eclipse of 12 August 2026, on the globe and as seen from the ground](docs/images/eclipse.jpg) **Eclipses**, on the globe and from the ground | ![The Earth beside Jupiter at true size, with their figures](docs/images/compare.jpg) **Compare** two bodies at true size |
| ![Travelling to Jupiter at the speed of light, with Jupiter still a dot](docs/images/true-scale.jpg) **True scale**, at the speed of light | <img src="docs/images/phone.jpg" width="200" alt="Jupiter and its facts on a phone"> On a **phone** |

**Status: milestones 1 to 5 of 6 are done, and so is most of 6, the polish.** The planets follow their real oval
orbits, with the eight largest moons around them. You can watch any solar or lunar
eclipse, and compare two bodies at their true sizes. You can also pause time, change its
speed or go to a date, and travel at the speed of light at true scale. Follow eight spacecraft, from
Voyager to Europa Clipper, through every step of their missions, and visit asteroids and Pluto. The layout adapts to phones.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. Download this project (green **Code** button, then **Download ZIP**) and unzip it.
3. Open a terminal in the unzipped folder and run:

   ```sh
   npm install
   npm run dev
   ```

4. Open the address it prints, usually http://localhost:5173.

`npm test` checks the astronomy against published figures, such as NASA's eclipse tables.
`npm run test:browser` uses the finished site in a real browser, in a computer and a phone
size. The first time, run `npx playwright install chromium` before it.
`npm run build` checks the types and makes the finished site in `dist/`.

## Controls

| Action | Mouse | Touch |
|---|---|---|
| Rotate | Drag | One finger |
| Zoom | Scroll | Pinch |
| Pan | Right-drag | Two fingers |
| Visit a body | Click it, its name, or its entry in the list | Tap it, its name, or its entry in the list |
| Go to the next or previous body | Buttons under the facts | Buttons under the facts |
| Return to the whole system | **Whole system** in the list, **Close**, or Esc | **Whole system** in the list, or **Close** |
| See real sizes and distances | **True scale** | The same |
| Travel at the speed of light | In **True scale**, visit a body and then pick another | The same |
| See asteroids and Pluto | **Asteroids**, then pick one in the list | The same |
| Follow a spacecraft | **Spacecraft**, then pick one. Pick a moment in its timeline, or **Play the whole mission** | The same |
| Watch an eclipse | **Eclipses**, then pick one | The same |
| Compare two bodies | **Compare** | The same |
| Pause or play time | The button at the left of the time bar | The same |
| Change the speed | The menu in the time bar, from 10 minutes to 100 days per second | The same |
| Go to a date | The date in the time bar. **Now** returns to today | The same |

## True scale, and the speed of light

**True scale** switches to real sizes and distances, where one unit is one kilometre. The planets become dots
in a great emptiness. From one body to another you travel at the speed of light and never faster. To get
there sooner, let time run faster:

| From the Earth to | Light needs about | At 1 min/s | At 10 min/s |
|---|---|---|---|
| The Moon | 1.3 seconds | At once | At once |
| The Sun | 8 minutes | 8 s | 1 s |
| Jupiter | 35 to 52 minutes | 35 to 52 s | 4 to 5 s |
| Neptune | 4 hours | 4 minutes | 24 s |

The app adds a few seconds to set off and to slow down. **Arrive now** skips the rest, and moves the clock on
by as much.

## Three scales instead of one on the map

At true scale the Earth is about 11,700 of its own diameters from the Sun, so
every planet would be an invisible speck. Planet sizes, distances
from the Sun, and distances from a planet to its moons therefore have a scale each, all in [`src/lib/scale.ts`](src/lib/scale.ts). They keep the true
order from smallest to largest and nearest to farthest, but not the true
proportions. From afar, a planet is never drawn smaller than 8 pixels across, so that you can find it.
The figures in the panel are the real ones, and **Compare** shows true sizes.

## What is real and what is not

| | In the app |
|---|---|
| Direction of each planet from the Sun | Real for the date, from JPL's formula for 1800 to 2050 |
| Tilt and direction of each axis | Real |
| Which side of the Earth faces the Sun | Real after going to a date, and at 1 hour per second or slower. After a higher speed it needs up to a minute to get there |
| Places of the moons | Real to about 1 degree from 1960 to 2050, and Titan to 3.5, on round orbits. Our Moon is far more exact. At high speeds fast moons run behind, and catch up slowly once you slow down. Our Moon can then stay a few degrees off until you go to a date |
| Eclipse dates, types and shadows | Worked out from real sizes and distances. Within 2 minutes of NASA's times for 2021 to 2030 |
| The Moon's distance during an eclipse | **Not real.** It is drawn far too close, so the picture alone would give the wrong shadow |
| Brightness of the red Moon | **Not real.** It is drawn brighter, so that you can see it |
| Paths of the spacecraft | Real, from JPL. After today they are JPL's plan |
| Orbits of asteroids and Pluto, and the dots of the belt | Real, from JPL. The belt has about 2,000 of the largest |
| Shapes of the spacecraft and small asteroids | **Sketches**, in the right size at true scale |
| Spacecraft near a planet, in the main view | **Moved outwards**, or they would vanish inside the enlarged planet. True scale does not do this |
| Stars | **Not real**, but the band of the Milky Way is where it should be |
| Glow of the air around Venus, Earth and Mars | **Not real.** It is much thicker than the air is |
| Sizes and distances in the main view | **Compressed**, see above |
| Sizes and distances in **True scale** | Real. From afar, dots mark bodies that would be too small to see |
| What you would see near the speed of light | **Not shown.** The sky would look squeezed and change colour |

## Why the speeds are not 1x to 1000x

If 1x meant real time, the Earth would still need almost nine hours to go around the
Sun at 1000x, and nothing would seem to move. So each speed says how much simulated
time passes in one real second:

| Speed | What it is good for |
|---|---|
| 10 min/s | Eclipses. The Moon's shadow crosses the Earth in about half a minute. |
| 1 hour/s | Watching a planet spin. The Earth turns once in 24 seconds. |
| 1 day/s | Slow orbits. Mercury goes around in 88 seconds. |
| 10 days/s | The starting speed. The Earth goes around in about 37 seconds. |
| 100 days/s | The outer planets. Jupiter goes around in about 43 seconds. |

## Fast enough to forget about

- Moving things changes the 3D objects directly. React does no work in a frame.
- The code for each frame reuses its objects. That cut the memory used per frame
  from 43 KB to 14 KB in the view of the whole system. Most of the rest is Three.js itself.
- While time is paused and the camera is still, nothing is drawn at all.
- One frame takes about 30 draw calls, and about half a millisecond of JavaScript.

These were measured in Chromium on a computer without a graphics card, so they say nothing
about frames per second on a real device.

## Learn how it works

[docs/how-it-works.md](docs/how-it-works.md) explains each part, and why it is there.

## Sources

- Planet figures: [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
- Known moons, read in December 2026: [NASA JPL](https://ssd.jpl.nasa.gov/sats/discovery.html).
  New ones are still being found, so these numbers go out of date.
- Facts: NASA's page for each body, such as [Mars](https://science.nasa.gov/mars/facts/)
- Planet orbits: [NASA JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- Axes, and places of the moons: the IAU's figures, in [NASA's constants file](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc)
- Paths of spacecraft, orbits of asteroids and Pluto: NASA/JPL-Caltech, [Horizons](https://ssd.jpl.nasa.gov/horizons/)
  and the [Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html), saved in December 2026 by [this script](scripts/fetch-jpl.mjs)
- Missions: NASA's page for each, such as [Voyager](https://science.nasa.gov/mission/voyager/)
- Asteroid figures: [NASA Asteroid Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/asteroidfact.html)
- Moon sizes and distances: [NASA JPL](https://ssd.jpl.nasa.gov/sats/phys_par/)
- Our Moon's place: Jean Meeus, *Astronomical Algorithms*, chapter 47
- Eclipses to check against: [NASA, solar](https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html)
  and [lunar](https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html), by Fred Espenak
- Surface maps: NASA, JPL, USGS, UCLA, MPS, DLR, IDA, Johns Hopkins APL, Southwest Research Institute, Lunar and Planetary Institute, Space Science Institute, Solar System Scope, Shady Tex and NestaEric, some under
  CC BY 4.0. See the [full credits](src/assets/textures/CREDITS.md).

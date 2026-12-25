# Orbital, interactive space explorer

An interactive 3D view of the Sun and its eight planets, in the style of a
scientific instrument. Built with React, TypeScript, Three.js (through React
Three Fiber), Zustand and Vite.

**[Open the live site](https://theo-arampatzis.github.io/orbital-interactive-space-explorer/)**. It updates by
itself after each merge into `main` ([how](.github/workflows/publish.yml)).

**Status: milestone 3 of 6, Simulation Engine.** The planets orbit and spin, and you
can pause time, change its speed or go to a date. Pick the Sun or any planet from the
list, or in the 3D view, to fly to it and read its figures and a few facts. The
layout adapts to phones. Moons and oval orbits are milestone 4.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. Download this project (green **Code** button, then **Download ZIP**) and unzip it.
3. Open a terminal in the unzipped folder and run:

   ```sh
   npm install
   npm run dev
   ```

4. Open the address it prints, usually http://localhost:5173.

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
| Pause or play time | The button at the left of the time bar | The same |
| Change the speed | The menu in the time bar, from 1 hour to 100 days per second | The same |
| Go to a date | The date in the time bar. **Now** returns to today | The same |

## Two scales instead of one

At true scale the Earth is about 11,700 of its own diameters from the Sun, so
every planet would be an invisible speck. Sizes and distances therefore have a
scale each, both in [`src/lib/scale.ts`](src/lib/scale.ts). They keep the true
order from smallest to largest and nearest to farthest, but not the true
proportions. The figures in the panel are the real ones.

## Why the speeds are not 1x to 1000x

If 1x meant real time, the Earth would still need almost nine hours to go around the
Sun at 1000x, and nothing would seem to move. So each speed says how much simulated
time passes in one real second:

| Speed | What it is good for |
|---|---|
| 1 hour/s | Watching a planet spin. The Earth turns once in 24 seconds. |
| 1 day/s | Slow orbits. Mercury goes around in 88 seconds. |
| 10 days/s | The starting speed. The Earth goes around in about 37 seconds. |
| 100 days/s | The outer planets. Jupiter goes around in about 43 seconds. |

## Learn how it works

[docs/how-it-works.md](docs/how-it-works.md) explains each part, and why it is there.

## Sources

- Planet figures: [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
- Known moons, read in December 2026: [NASA JPL](https://ssd.jpl.nasa.gov/sats/discovery.html).
  New ones are still being found, so these numbers go out of date.
- Facts: NASA's page for each body, such as [Mars](https://science.nasa.gov/mars/facts/)
- Positions and average orbit speeds: [NASA JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- Surface maps: NASA, USGS, Solar System Scope, Shady Tex and NestaEric, some under
  CC BY 4.0. See the [full credits](src/assets/textures/CREDITS.md).

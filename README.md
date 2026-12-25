# Orbital, interactive space explorer

An interactive 3D view of the Sun and its eight planets, in the style of a
scientific instrument. Built with React, TypeScript, Three.js (through React
Three Fiber), Zustand and Vite.

**[Open the live site](https://theo-arampatzis.github.io/orbital-interactive-space-explorer/)**. It updates by
itself after each merge into `main` ([how](.github/workflows/publish.yml)).

**Status: milestone 2 of 6, Exploration UI.** Pick the Sun or any planet from the
list, or in the 3D view, to fly to it and read its figures and a few facts. The
layout adapts to phones. The planets do not move yet. That is milestone 3.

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

## Two scales instead of one

At true scale the Earth is about 11,700 of its own diameters from the Sun, so
every planet would be an invisible speck. Sizes and distances therefore have a
scale each, both in [`src/lib/scale.ts`](src/lib/scale.ts). They keep the true
order from smallest to largest and nearest to farthest, but not the true
proportions. The figures in the panel are the real ones.

## Learn how it works

[docs/how-it-works.md](docs/how-it-works.md) explains each part, and why it is there.

## Sources

- Planet figures: [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
- Known moons, read in December 2026: [NASA JPL](https://ssd.jpl.nasa.gov/sats/discovery.html).
  New ones are still being found, so these numbers go out of date.
- Facts: NASA's page for each body, such as [Mars](https://science.nasa.gov/mars/facts/)
- Positions, for 1 January 2000: [NASA JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- Surface maps: NASA, USGS, Solar System Scope, Shady Tex and NestaEric, some under
  CC BY 4.0. See the [full credits](src/assets/textures/CREDITS.md).

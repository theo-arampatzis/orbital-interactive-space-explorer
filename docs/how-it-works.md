# How Orbital works

Read this from top to bottom once, with the code open beside it. Each section
says what a part does, why it exists, and where it lives.

## The big picture

```
data/bodies.ts  ->  lib/orbit.ts, moon.ts, axis.ts   (where things really are)
                          |                  |
                    lib/scale.ts      lib/eclipses.ts   (real shadows)
                          |                  |
                          +---- scene/* -----+   (what you see in 3D)
                                        |
                                     store.ts   (selection, play, speed)
                                     lib/clock.ts  (the simulated date)
                                        |
                                      ui/*      (the text on top)
```

Facts go in at the left and become a picture. The 3D scene and the text panel
never talk to each other directly. Both read the store.

The important line is the one between real and compressed. Orbits, moons and eclipses are
worked out in real kilometres. Only `lib/scale.ts` squeezes them to fit the screen, last.

There are two exceptions to the store rule. The simulated date is in `lib/clock.ts`, which both sides
read. And the camera measures how much of the screen the panels leave free, so it
can centre a planet there. See `lib/clearArea.ts` below.

## The tools

| Tool | What it does here |
|---|---|
| **Three.js** | Draws 3D in the browser, using the graphics card through WebGL. |
| **React Three Fiber** | Lets us write Three.js objects as React components. `<mesh>` becomes a `THREE.Mesh`. |
| **drei** | Ready-made helpers for it: camera controls, thick lines, labels, stars. |
| **Zustand** | Holds the small amount of state that several parts share. |
| **TypeScript** | Catches mistakes in the planet data and code before the page runs. |
| **Vitest** | Runs the tests: `npm test`. |
| **Vite** | Runs the project while you work and packs it for publishing. |

## The parts

### `data/bodies.ts`: the facts

A typed list of the Sun, the planets and the eight largest moons. No drawing code. A planet cannot be added
without, say, an axial tilt, because the `Planet` type requires one. The sources
of the figures and facts are listed in the file. `BODIES` is all of them in one list,
in the order the app shows them. Each planet has six numbers for its orbit, and each number
has a slow drift per century.

### `lib/orbit.ts`: oval orbits

Three facts, found by Johannes Kepler around 1610, are all it takes:

1. An orbit is an oval (an *ellipse*), and the Sun is not in the middle but to one side.
2. A planet is fast when it is near the Sun and slow when it is far away.
3. The bigger the orbit, the longer the year.

The code starts with where the planet would be at a steady speed. Then it has to correct for
fact 2. That is *Kepler's equation*, and no formula solves it directly. So `solveKepler`
guesses, measures the error, and improves the guess, until the error is tiny. This is
*Newton's method*, and it needs only a few rounds. The rest is turning the flat oval to
its real tilt and direction.

A position depends only on the date. Nothing is added up frame by frame, which is why the
app can jump to any date at once and small errors never pile up.

### `lib/moon.ts`: our Moon

The Sun pulls on the Moon too, and an oval is not good enough for eclipses. So this file adds
up a list of waves, each with its own rhythm and size, to the Moon's average place. The method
is from a well-known book, Jean Meeus's *Astronomical Algorithms*. The app uses the largest
waves and leaves out the tiny ones.

### `lib/axis.ts`: tilts and turns

The direction of each north pole and how far each body has turned, from figures that
astronomers have agreed on (the IAU). So the seasons fit the date, and when it is noon in
Greenwich, Greenwich faces the Sun.

The seven other moons use the same figures for their *place*. Each always shows its planet the
same side. So if you know which way that side points, you know where the planet is, and that
gives you where the moon is.

### `lib/scale.ts`: from kilometres to scene units

True proportions would make the planets invisible, so distances and sizes are each compressed
by raising them to a power below 1. Jupiter is 11 times as wide as the Earth in reality
and about 3 times here. Only the length changes. The direction from the Sun stays exact.

Moons have true proportions next to their own planet, but their distance is squeezed even more.
At a milder scale our Moon would run into Venus. A test checks that no moon can touch
a neighbouring planet.

### `lib/eclipses.ts`: when a shadow lands

An eclipse needs the Sun, Earth and Moon in one line. This file goes from one new or full Moon
to the next and asks how near the shadow passes:

- **Solar eclipse** (new Moon): does the Moon's shadow touch the Earth?
- **Lunar eclipse** (full Moon): does the Moon touch the Earth's shadow?

Most months the answer is no, because the Moon's orbit is tilted by 5 degrees.

A shadow in space has two parts. In the dark core (*umbra*) the Sun is fully hidden. In the wide
half-shade (*penumbra*) it is partly hidden. The Moon's core is a cone that comes to a point at
about the distance of the Earth. If it reaches the ground, the eclipse is total. If it ends just
short, a bright ring is left, which is an *annular* eclipse.

`eclipses.test.ts` compares the result with NASA's tables for 2021 to 2030. All 43 eclipses in it
have the right type, a time within 2 minutes, and nearly the same depth. There is a 44th in
NASA's table, in July 2027. The Moon only touches the edge of the half-shade by a thousandth of its
width, and here it just misses.

### `lib/format.ts`: from numbers to text

Adds commas and units, and picks days or years, hours or days. It also works out
comparisons such as "11.2 × Earth" from the data, so they cannot disagree with it.

### `lib/clearArea.ts`: where to centre the picture

The panels cover part of the screen, so a planet in the exact middle would look
off-centre, or on a phone sit half behind the facts. The page has an empty box
that fills whatever space the panels leave. This file measures that box, and the
camera centres on it. The stylesheet can move the panels and the camera follows.

### `lib/clock.ts`: the simulated time

Holds one number, the days since noon on 1 January 2000, and moves it on by a little
in each frame: real seconds passed times the chosen speed. Using the seconds that
passed, and not a fixed step, makes time run equally fast on a slow and a fast screen.

Some motions have a speed limit. At 10 days per second the Earth would turn ten
times a second, or 60 degrees between two frames, and would seem to flicker or run
backwards, like wheels in a film. So `LimitedTime` gives spins, and the moons of each planet,
a time of their own that runs no faster than you can follow. All spins slow down by the
same factor, so Jupiter still spins faster than the Earth. When you pause or slow down, these
times jump to the real one, so a still picture is right for its date.

### `store.ts`: what is selected, and how time runs

`playing` and `daysPerSecond` are set by the time bar. `eclipse` is the eclipse on show, if any. The selection is one value,
`selectedId`, and one action, `select`. A click in the 3D scene
or in the list sets it, and the list, the panel, the ring, the orbit line and the
camera all react. Without a store, these values would have to be handed down through
every component between.

### `scene/SpaceScene.tsx`: the stage

Creates the 3D canvas and puts everything in it. `Suspense` waits for the
surface maps to load before showing the bodies.

### `scene/Planet.tsx` and `Moon.tsx`: one component for each kind

A sphere with a picture wrapped around it (a *texture*). All planets use one component and all
moons another, with different data. A moon sits inside its planet's group, so it is carried
around the Sun and only has to know its place next to the planet.

In each frame a planet asks `lib/scale.ts` where it is now and moves there. The spin is inside
the tilt, so the axis keeps pointing the same way all year. On the real Earth, that is what
causes the seasons.

### `scene/eclipseShade.tsx`: the shadow on the globe

This is the part to be most careful about. In the 3D view the Moon is much too close to the Earth,
so an ordinary computer-graphics shadow would have the wrong size and be in the wrong place. It would
also give an eclipse far too often.

So the app does not use the picture. For every pixel of the Earth, a small program on the
graphics card (a *shader*) asks: standing here, with the real sizes and distances, how much of
the Sun does the Moon cover? It dims the sunlight by that part. The dark dot and the soft shade
around it come out by themselves, in the right place on the map. For a lunar eclipse the same
program runs on the Moon, with the Earth in the way, and adds the red light.

`ShadowMarker` draws a ring around the dot, which is only 100 to 250 km wide.

### `scene/Clock.tsx`, `Spin.tsx` and `frameOrder.ts`: what happens in a frame

`Clock` moves the time on. `Spin` turns a body around its axis. `frameOrder.ts` fixes
the order: time, then planets, then camera, then labels. If the camera moved before
the planets, everything it follows would trail one frame behind and shake.

### `scene/PlanetRing.tsx`: Saturn's rings

A flat disc with a hole. The picture of the rings is a strip from inner to outer
edge, so the code tells each point of the disc which part of the strip to use.
Those instructions are called *UV coordinates*.

### `scene/Sun.tsx`: the light source

The Sun holds the light that makes day and night on the planets. Its own
material ignores lighting, since it is what shines. The glow is a soft gradient
that always faces the camera.

### `scene/SelectableBody.tsx`: clicking

Wraps any body and adds clicking, the name label and the selection ring. Three.js
finds what was clicked by sending an invisible ray from the camera through the
mouse pointer (*raycasting*). If the mouse moved more than 4 pixels it was a
camera drag, so it does not count as a click. The labels are HTML buttons, but the
Tab key skips them, because the list offers the same choices in a better order.

### `scene/CameraRig.tsx`: the camera

`OrbitControls` handles rotating, zooming and panning. When a body is selected,
this component flies the camera there over 1.8 seconds, starting and ending
gently. Dragging during the flight takes over at once. People who have asked
their device for reduced motion get a jump instead of a flight.

After the flight the camera travels with the planet: in each frame it moves exactly as
far as the planet did. It does not turn with it, so over one orbit you see the planet's
day side and its night side. During a flight both ends can be moving, so the start and
the end are stored relative to their planets and worked out again in every frame.

To centre a planet between the panels, it slides the finished picture with
`setViewOffset`. Turning the camera instead would leave the planet off its axis,
and it would swing about when you rotate the view.

### `scene/OrbitPath.tsx`: the orbit lines

Points along each oval, joined up. Look at Mercury and Mars: the Sun is clearly not in the
middle. The compressed distances make the ovals look a little rounder than they are.

### `scene/ComparisonView.tsx`: true sizes

A second, small 3D view that shows two bodies at one scale. Its camera has no perspective
(*orthographic*), so neither looks bigger for being nearer.

### `ui/`: the text on top

- `BodyList` is the list of the Sun and planets. Moons appear in it under the selected planet. Its small pictures are the same
  surface maps the 3D spheres use.
- `FactsPanel` shows the figures and facts for the selected body, with buttons for
  the one before and after it.
- `EclipsesDialog` lists the next eclipses, and `EclipsePanel` takes the place of the facts
  while one plays. `EclipseView` draws what you would see in the sky, in real proportions.
- `CompareDialog` puts two bodies side by side.
- `Dialog` is the window both use. It is the browser's own `<dialog>`, which handles the Tab and
  Esc keys and the focus.
- `TimeControls` is the time bar. The date is an ordinary date field, updated ten times
  a second. Choosing a date goes there and pauses.
- `Help` holds the controls and the credits. It starts folded away on a phone.
  Its licences link works only in the built site (`npm run build`, then
  `npm run preview`), because the build collects the texts into `licences.txt`.
- `ErrorBoundary` shows a helpful message if the browser cannot do 3D, in place of
  a blank page.

### `styles.css`: one page, two layouts

The page is a CSS grid with named areas: title, tools, bodies, clear, time, facts and help. On
a wide screen the list is a sidebar and the facts sit on the right. At 820 pixels
or less, one *media query* rearranges the same areas: the list becomes a row to
swipe at the bottom, near the thumb, and the facts open above it. The React
components are the same in both.

## Questions an interviewer might ask

**Why does the flight use `useRef` and not `useState`?**
The camera moves on every frame, around 60 times a second. Changing React state
that often would make React redo its work each time. `useFrame` changes the
Three.js camera directly, and React is not involved.

**Why Zustand and not React Context?**
Each component subscribes to just the piece it needs. Selecting Mars re-renders
Mars and the previously selected planet, not all eight.

**How does the phone layout work?**
The components do not know which layout they are in. CSS moves them, and the
camera measures the space that is left. So there is no second set of phone
components to keep in step.

**Why do Venus and Uranus "spin backwards"?**
They turn the opposite way to the other planets. NASA marks this with a minus sign
on the rotation period, and the app turns the sign into words.

**Why is the simulated date not in the store?**
Every component that reads a store value re-renders when it changes, and the date
changes on every frame. The store has what people choose, such as the speed. The clock
is a plain object that the 3D code reads directly.

**Why are the speeds in days per second?**
At 1000 times real time the Earth still needs almost nine hours for one orbit. Simulated
time per second gives motion you can see, and says what you are looking at.

**Why is the picture not to scale?**
See `lib/scale.ts` above. It is a deliberate trade: correct order and readable
view, in exchange for true proportions. The panel always shows the real figures.

**Are the positions real?**
The directions are, closely. JPL gives its planet formula an error of well under one degree
for 1800 to 2050. The moons other than ours are on round orbits here, which puts them up to a few
degrees off. Outside those years everything slowly gets less exact.

**How do you know the eclipses are right?**
There is a test with NASA's table of ten years of eclipses. The code never sees the table while
it works. It only knows the orbits, and the dates come out the same.

**Why not use the shadows that Three.js has?**
They follow the picture, and the picture is not to scale. See `eclipseShade.tsx` above.

**Why is there not an eclipse every month?**
The Moon's orbit is tilted by 5 degrees. That sounds small, but at the Moon's distance it is
more than 30,000 km up or down, and the Earth is only 12,756 km wide.

**Why are the moons of Mars missing?**
They are 22 and 12 km wide. In true proportion to Mars they would be smaller than a pixel.

**What else is simplified?**
- The Earth is a perfect ball. The real one is a little flat, which moves an eclipse path slightly.
- Clocks are treated as 69 seconds behind steady astronomical time, which is right for today. In other
  centuries the gap differs, by minutes or more, and so do the eclipse times.
- Only the Earth and the Moon cast shadows on each other. Jupiter's moons have eclipses too, but
  not here.
- The red of an eclipsed Moon is much brighter here than in reality.
- Large parts of some moon maps are painted guesses, because no spacecraft has photographed them well.

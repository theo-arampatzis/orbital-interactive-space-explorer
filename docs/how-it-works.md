# How Orbital works

Read this from top to bottom once, with the code open beside it. Each section
says what a part does, why it exists, and where it lives.

## The big picture

```
data/bodies.ts  ->  lib/scale.ts  ->  scene/*   (what you see in 3D)
                                        |
                                     store.ts   (selection, play, speed)
                                     lib/clock.ts  (the simulated date)
                                        |
                                      ui/*      (the text on top)
```

Facts go in at the left and become a picture. The 3D scene and the text panel
never talk to each other directly. Both read the store.

There are two exceptions. The simulated date is in `lib/clock.ts`, which both sides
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
| **Vite** | Runs the project while you work and packs it for publishing. |

## The parts

### `data/bodies.ts`: the facts

A typed list of the Sun and planets. No drawing code. A planet cannot be added
without, say, an axial tilt, because the `Planet` type requires one. The sources
of the figures and facts are listed in the file. `BODIES` is the Sun and planets
in one list, in the order the app shows them.

### `lib/scale.ts`: from kilometres to scene units

True proportions would make the planets invisible, so sizes and distances are
each compressed by raising them to a power below 1. Jupiter is 11 times as wide
as the Earth in reality and about 3 times here. The file also turns a planet's
angle around the Sun into an x, z position with cosine and sine.

That angle is the planet's angle on 1 January 2000 plus its average speed times the
days since then. So a position depends only on the date. Nothing is added up frame by
frame, which is why the app can jump to any date at once and small errors never pile up.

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

There is a second number for spin. At 10 days per second the Earth would turn ten
times a second, or 60 degrees between two frames, and would seem to flicker or run
backwards, like wheels in a film. So spins are never shown faster than six hours per
second. All bodies slow down by the same factor, so Jupiter still spins faster than
the Earth, and Venus still barely moves.

### `store.ts`: what is selected, and how time runs

`playing` and `daysPerSecond` are set by the time bar. The selection is one value,
`selectedId`, and one action, `select`. A click in the 3D scene
or in the list sets it, and the list, the panel, the ring, the orbit line and the
camera all react. Without a store, these values would have to be handed down through
every component between.

### `scene/SpaceScene.tsx`: the stage

Creates the 3D canvas and puts everything in it. `Suspense` waits for the
surface maps to load before showing the bodies.

### `scene/Planet.tsx`: one component, eight planets

A sphere with a picture wrapped around it (a *texture*), tilted by the planet's
real axial tilt. All eight planets use this component with different data.

In each frame it asks `lib/scale.ts` where the planet is now and moves it there. The
spin is inside the tilt, so the axis keeps pointing the same way all year. On the real
Earth, that is what causes the seasons.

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

A circle at each planet's distance. Real orbits are slightly oval, which the plan
leaves for milestone 4.

### `ui/`: the text on top

- `BodyList` is the list of the Sun and planets. Its small pictures are the same
  surface maps the 3D spheres use.
- `FactsPanel` shows the figures and facts for the selected body, with buttons for
  the one before and after it.
- `TimeControls` is the time bar. The date is an ordinary date field, updated ten times
  a second. Choosing a date goes there and pauses.
- `Help` holds the controls and the credits. It starts folded away on a phone.
  Its licences link works only in the built site (`npm run build`, then
  `npm run preview`), because the build collects the texts into `licences.txt`.
- `ErrorBoundary` shows a helpful message if the browser cannot do 3D, in place of
  a blank page.

### `styles.css`: one page, two layouts

The page is a CSS grid with named areas: title, bodies, clear, time, facts and help. On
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
Close, but not exact. Each planet starts from its mean longitude in NASA JPL's tables
and moves at the average speed from the same tables, on a flat, round orbit. Real
planets speed up near the Sun and slow down far from it. That puts Mercury up to about
24 degrees from its true place, Mars about 11, and the Earth about 2. Oval orbits in
milestone 4 fix most of this. JPL made these figures for the years 1800 to 2050.

**What else is simplified?**
The amount of each tilt is real, but its direction is not, so the seasons do not match
the date. Which side of a planet faces you at a given moment is not real either.

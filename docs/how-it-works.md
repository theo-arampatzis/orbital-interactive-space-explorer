# How Orbital works

Read this from top to bottom once, with the code open beside it. Each section
says what a part does, why it exists, and where it lives.

## The big picture

```
data/bodies.ts  ->  lib/scale.ts  ->  scene/*   (what you see in 3D)
                                        |
                                     store.ts   (which body is selected)
                                        |
                                      ui/*      (the text on top)
```

Facts go in at the left and become a picture. The 3D scene and the text panel
never talk to each other directly. Both read the store.

There is one exception. The camera measures how much of the screen the panels
leave free, so it can centre a planet there. See `lib/clearArea.ts` below.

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

### `lib/format.ts`: from numbers to text

Adds commas and units, and picks days or years, hours or days. It also works out
comparisons such as "11.2 × Earth" from the data, so they cannot disagree with it.

### `lib/clearArea.ts`: where to centre the picture

The panels cover part of the screen, so a planet in the exact middle would look
off-centre, or on a phone sit half behind the facts. The page has an empty box
that fills whatever space the panels leave. This file measures that box, and the
camera centres on it. The stylesheet can move the panels and the camera follows.

### `store.ts`: what is selected

One value, `selectedId`, and one action, `select`. A click in the 3D scene
or in the list sets it, and the list, the panel, the ring, the orbit line and the
camera all react. Without a store, that value would have to be handed down through
every component between.

### `scene/SpaceScene.tsx`: the stage

Creates the 3D canvas and puts everything in it. `Suspense` waits for the
surface maps to load before showing the bodies.

### `scene/Planet.tsx`: one component, eight planets

A sphere with a picture wrapped around it (a *texture*), tilted by the planet's
real axial tilt. All eight planets use this component with different data.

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
- `Help` holds the controls and the credits. It starts folded away on a phone.
  Its licences link works only in the built site (`npm run build`, then
  `npm run preview`), because the build collects the texts into `licences.txt`.
- `ErrorBoundary` shows a helpful message if the browser cannot do 3D, in place of
  a blank page.

### `styles.css`: one page, two layouts

The page is a CSS grid with named areas: title, bodies, clear, facts and help. On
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

**Why is the picture not to scale?**
See `lib/scale.ts` above. It is a deliberate trade: correct order and readable
view, in exchange for true proportions. The panel always shows the real figures.

**Are the positions real?**
They are each planet's mean longitude on 1 January 2000, from NASA JPL, placed on
flat circular orbits. That makes them a good starting point for milestone 3, when
time starts to run.

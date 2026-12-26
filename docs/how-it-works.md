# How Orbital works

Read this from top to bottom once, with the code open beside it. Each section
says what a part does, why it exists, and where it lives.

## The big picture

```
data/*.ts, data/saved/  ->  lib/orbit.ts, moon.ts, axis.ts, ovals.ts, tracks.ts
                          |                  |        (where things really are)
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
| **drei** | Ready-made helpers for it: camera controls, thick lines, loading pictures. |
| **Zustand** | Holds the small amount of state that several parts share. |
| **TypeScript** | Catches mistakes in the planet data and code before the page runs. |
| **Vitest** | Runs the tests of the calculations: `npm test`. |
| **Playwright** | Opens the finished site in a real browser and uses it: `npm run test:browser`. |
| **Vite** | Runs the project while you work and packs it for publishing. |

## What happens in one frame

A screen shows about 60 pictures a second. For each one, `useFrame` runs our code in this order:

1. `Clock` moves the time on.
2. The planets and moons go to their places, and turn.
3. The camera follows.
4. `OnScreen` places the names.
5. Three.js draws the picture.

Two rules keep this fast. First, React is not involved. It is told about choices, such as a
new selection, and never about movement. Second, the code makes as few new objects as it can. A new
`Vector3` is cheap, but hundreds of them a second become rubbish that the browser has to clean
up, and the picture can stop for a moment while it does. So functions such as
`planetPosition` take a `result` to fill in, and use the same one every time.

While time is paused, the picture would be the same each time, so no frames are drawn. See
`Redraw.tsx`.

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

### `data/saved/` and `scripts/fetch-jpl.mjs`: figures from NASA JPL

JPL has a free service, *Horizons*, that says where any spacecraft or asteroid is at any moment. The app
does not ask it while you look at the page, because JPL's rules forbid that for websites. So a script asks
beforehand and saves the answers as files. The page then also works when JPL's service is down, and
opens faster. Run the script again to get newer figures.

The answers are long: Cassini's path alone is more than 200,000 lines. The script throws away every
line that can be worked out from its neighbours. That leaves a few thousand numbers.

### `lib/tracks.ts`: where the spacecraft are

A spacecraft swings past planets and fires its engines, so no single oval fits. Instead, the file has a
list of moments with a place *and a speed* for each. Between two of them there is exactly one simple
curve that has the right place and speed at both ends (a *Hermite curve*). That is why Voyager 1 needs
only a handful of moments between Saturn and today: it flies almost straight.

Near a planet, the path is measured from that planet and not from the Sun. The app's own planets are
off by up to a few thousandths of their distance, which is more than the width of Jupiter. Measured from
the Sun, Voyager could seem to fly through it. Measured from Jupiter, it passes exactly as
closely as it did in 1979.

The file of paths is fetched only when somebody first asks for the spacecraft.

### `lib/ovals.ts`: asteroids and Pluto

These do follow ovals, but the planets keep pulling them a little to the side. JPL's oval for one
day is slowly less right for other days. So there is one for every four years, or for every year if the
asteroid comes near the Earth. In between, one changes evenly into the next. The app used to switch to the nearest
one, and then an asteroid jumped a little on that day. For Apophis there is one for just before 13 April 2029 and
one for just after, because on that day the Earth bends its orbit.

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
gives you where the moon is. The IAU's figures alone put the moons up to 4 degrees off, so the turns are
adjusted to JPL's places for 1960 to 2050. Triton's whole orbit also swings round, once in about 690 years.

### `lib/scale.ts`: from kilometres to scene units

On the normal map, true proportions would make the planets invisible, so distances and sizes are each
compressed by raising them to a power below 1. Jupiter is 11 times as wide as the Earth in reality
and about 3 times here. Only the length changes. The direction from the Sun stays exact.

Moons have true proportions next to their own planet, but their distance is squeezed even more.
At a milder scale our Moon would run into Venus. A test checks that no moon can touch
a neighbouring planet.

Spacecraft need one more trick. The map draws Jupiter hundreds of times too large, so a craft that flies past
would vanish inside it. `craftPosition` moves it outwards near the planets it visits, by a rule much like that of the moons,
and fades that out farther away. The direction from the planet stays the real one.
The line of its path does the same close up. In the view of the whole system the line is the plain curve, because
so many small bends would only distract there. The craft then follows that curve too (`craftFarPosition`), and only
goes along the outside of a planet that is in the way.

**True scale** is a switch in the same file. When it is on, each function gives back the real
number, and one unit is one kilometre. The planets, moons, orbits and camera all ask this file, so
hardly anything else has to know about it. After a switch the whole 3D scene is built again.

### `lib/light.ts`: the speed of light

Light goes 299,792 km in a second, and at true scale nothing goes faster. So a trip to
Neptune takes about four hours. To see it in less, you let *time* run faster, not the ship. At
10 minutes per second those four hours pass in under half a minute, and the date moves on by
four hours. "Arrive now" is honest too: it moves the clock on by the rest of the trip.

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

Some motions would get too fast to see. At 10 days per second the Earth would turn ten
times a second, or 60 degrees between two frames, and would seem to flicker or run
backwards, like wheels in a film. So `LimitedTime` gives each spin and each moon a time of its own.
At 1 hour per second and slower, that is the real time. Above that, ten times the speed shows as about
twice the speed. So a higher speed always looks faster, and nothing gets too fast to follow. All spins are slowed by the
same factor, so Jupiter still spins faster than the Earth. The slower moons, such as Titan, have their real speed up to 1 day per second.

These motions fall behind the date. When you slow down, each has the new speed at once, and then
goes a fifth faster or slower until it is in its real place. That takes up to about 40 seconds for Titan at 1 day per second. Pause
stops everything where it is. Choosing a date, **Now** or another scale puts everything in its real place at once.
A test goes through every change from one speed to another.

### `lib/labels.ts`: which names to show

On a phone the inner planets are so close together that their names would cover each other. This
goes through the names from the most important to the least. Each goes above its planet, or
below if that is taken, or away if both are. A name needs a little extra space to come back,
or it would flicker when two planets pass each other.

A name fades out when its moon goes behind the planet. It keeps moving with the moon while it fades. At first it
stopped where it was, and then jumped to where the moon came out, which looked as if the moon itself got stuck.

### `store.ts`: what is selected, and how time runs

`playing` and `daysPerSecond` are set by the time bar. `eclipse` is the eclipse on show, if any. The selection is one value,
`selectedId`, and one action, `select`. `group` says if the asteroids or the spacecraft are on show, and `replay` is true
while a whole mission plays. A click in the 3D scene
or in the list sets it, and the list, the panel, the ring, the orbit line and the
camera all react. Without a store, these values would have to be handed down through
every component between.

### `scene/SpaceScene.tsx`: the stage

Creates the 3D canvas and puts everything in it. `Suspense` waits for the
surface maps to load before showing the bodies. Until then the page says that it is loading.

### `scene/OnScreen.tsx`: names and smallest sizes

Works out where each body is on the screen, in pixels. With that it does two things. It enlarges
planets that would be too small to see. And it moves the names, after `lib/labels.ts` has
chosen them. The names are ordinary HTML buttons, made by `ui/Labels.tsx`.

### `scene/Redraw.tsx`: drawing only when needed

While time is paused, React Three Fiber draws a frame only when asked. This component asks when
the date jumps or the selection changes. The camera controls ask while you drag. The rest of
the time the graphics card does nothing, which saves battery.

### `scene/Starfield.tsx`, `SkyLight.tsx` and `Atmosphere.tsx`: the mood

The stars are random dots, but always the same ones, with more of them along the real
band of the Milky Way. `SkyLight` is a weak light from everywhere. It is stronger in the view of
the whole system, where many planets show their night side. `Atmosphere` is a slightly larger
ball around a planet. A small shader makes it glow at the edge, on the sunlit side only.

### `scene/Planet.tsx` and `Moon.tsx`: one component for each kind

A sphere with a picture wrapped around it (a *texture*). All planets use one component and all
moons another, with different data. A moon sits inside its planet's group, so it is carried
around the Sun and only has to know its place next to the planet.

In each frame a planet asks `lib/scale.ts` where it is now and moves there. The spin is inside
the tilt, so the axis keeps pointing the same way all year. On the real Earth, that is what
causes the seasons.

### `scene/SmallWorld.tsx`, `rock.ts` and `Belt.tsx`: asteroids

`SmallWorld` draws Pluto and the six asteroids you can visit. Ceres, Vesta and Pluto have maps made by spacecraft. The others are
a ball that `rock.ts` stretches to its real length and width, and then dents in made-up places.

`Belt` draws about 2,000 more as dots, each on its real orbit. Working out so many places would be
too much for the processor in every frame. So the graphics card does it: a small program (a *shader*) solves Kepler's
equation for each dot. The processor sends only one number per frame, the date.

### `lib/craftPath.ts`: the lines of the flights

It turns a mission into a line of points. Then it leaves out each point that a straight line passes close
enough to, so a long straight stretch needs only a few and a tight turn keeps many. You cannot see the
difference, and slow phones have much less to draw.

### `scene/Spacecraft.tsx` and `CraftModel.tsx`: spacecraft

Each craft is built from a few boxes, drums and a dish, in code. So no 3D files have to load, and nobody else's
work is used. The dish or the shield looks at the Sun.

At true scale Voyager is 17 metres long with a planet thousands of kilometres behind it. The graphics card has
limited steps to tell what is in front of what, and they cannot cover both. So close up the craft gets a small
part of those steps for itself, in front of everything else.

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

Wraps any body and adds clicking and the selection ring. Three.js
finds what was clicked by sending an invisible ray from the camera through the
mouse pointer (*raycasting*). If the mouse moved more than 4 pixels it was a
camera drag, so it does not count as a click. The names can be clicked too, but the
Tab key skips them, because the list offers the same choices in a better order.

### `scene/CameraRig.tsx` and `cameraView.ts`: the camera

`cameraView.ts` picks the place to look from: on the daylight side, away from the planet when
visiting a moon, and above the rings of Saturn. In some years they would otherwise be edge-on, as
a thin line. `CameraRig.tsx` brings the camera there.

`OrbitControls` handles rotating, zooming and panning. When a body is selected,
this component flies the camera there over 1.8 seconds, starting and ending
gently. It turns evenly from the old view to the new one (`turnBetween`). At first it looked at a point that
moved from one body to the other. When that point passed close by the camera, the picture swung round in an
instant. The facts open when the camera stops. Dragging during the flight takes over at once. People who have asked
their device for reduced motion get a jump instead of a flight.

After the flight the camera travels with the planet: in each frame it moves exactly as
far as the planet did. It does not turn with it, so over one orbit you see the planet's
day side and its night side. During a flight both ends can be moving, so the start and
the end are stored relative to their planets and worked out again in every frame.

To centre a planet between the panels, it slides the finished picture with
`setViewOffset`. Turning the camera instead would leave the planet off its axis,
and it would swing about when you rotate the view.

### `scene/LightTrip.tsx`: the trip at true scale

In each frame it moves the camera towards the body, at the lowest of three speeds: the speed of light, a
speed that suits the distance to the nearest ground, and one that suits the way still to go. So it
leaves gently, is as fast as light in between, and slows down in time. `steerPast` bends the way
around a body in between, such as the Sun. The goal moves during the trip, so the course is set again
in each frame.

**The arrival is one movement.** At first the camera flew to its place, then the facts opened, and then it had
to move again to make room for them. That looked bad. Now the trip ends while the planet is still small.
From there `CameraRig` does the rest in 4.5 seconds: it comes nearer, goes around to the daylight side
and leaves room for the facts, all at the same time. The facts open when it stands still. To know how much
room they will take, `lib/clearArea.ts` puts them on the page for a moment, measures, and hides them
again before anything is drawn. `comeToRest` lets it begin at exactly the
speed that the trip had, so you cannot see where one ends and the other begins. The camera looks at the
planet all the way, so the planet only grows. It also stops on the side it came from, if there is
enough daylight there, to turn as little as possible.

In the view of everything you are looking at a map, not standing somewhere. So from there the camera
simply zooms in. `zoomBetween` gets nearer by the same *factor* in each moment, such as ten times nearer
and then ten times again. In equal steps the planet would be a dot until the very last frame.

### Big numbers without shaking

At true scale Neptune is 4,500,000,000 km from the Sun, and the camera may be right beside
it. A graphics card works with about seven digits, which is not enough for both, and the picture would
shake. Four things prevent that:

- Three.js works out where things are *next to the camera* on the processor, with about 16 digits. Only
  that small result goes to the graphics card.
- `Atmosphere` used to measure from the Sun. Now it measures from the camera too.
- `orbitOutlineFrom` measures an orbit line from the planet, not from the Sun. Its points crowd
  together near the planet, because a straight piece of a coarser line would miss the planet by many
  times its own width.
- `DepthRange` changes the nearest distance that the camera draws, in every frame. The card has limited
  steps to tell what is in front of what, and this puts them where they are needed.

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
- `CraftPanel` shows a spacecraft: its timeline, how far away it is and how long its radio signal
  needs. Each moment of the timeline is a button that sets the date and goes there. Picking a craft
  in a year before its launch sets the date to today, so that there is something to see.
  `SmallWorldPanel` shows an asteroid.
- `Modes` has the buttons for the asteroids, the spacecraft and true scale. Only one group is shown at a time, so that the
  view stays readable.
- `EclipsesDialog` lists the next eclipses, and `EclipsePanel` takes the place of the facts
  while one plays. Another date ends it, and then time runs at its usual speed again. `EclipseView` draws what you would see in the sky, in real proportions.
- `CompareDialog` puts two bodies side by side.
- `Dialog` is the window both use. It is the browser's own `<dialog>`, which handles the Tab and
  Esc keys and the focus.
- `TimeControls` is the time bar. The date is an ordinary date field, updated ten times
  a second. Choosing a date goes there and pauses.
- `Help` holds the controls and the credits, folded away, and the link to the code.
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

## The tests

- `npm test` takes about a second. It compares the astronomy with published figures, and checks
  the clock, the names and the camera. One test goes through 30 years to see that Saturn's rings
  are never edge-on.
- The paths of the spacecraft are checked against NASA's published distances and dates.
- `npm run test:browser` clicks through the finished site, in a computer and a phone size. It
  checks that no names overlap, that nothing is drawn while paused, and that the page
  reports no errors.

GitHub runs both for each pull request.

## Questions an interviewer might ask

**How do you know it is fast?**
I measured it. In the browser's own tools you can see how much memory each function uses. The
view of the whole system used 43 KB per frame, and now uses 14 KB. One surprise was Saturn's ring:
Three.js draws a see-through, two-sided surface twice, and prepared it again each time. One
setting, `forceSinglePass`, ended that. Frames per second depend on the device, so check those on yours.

**Why draw nothing while paused?**
The picture would be the same. A phone would get warm for nothing.

**Why are some names missing?**
They would cover another name. Point at a planet, or zoom in, and its name appears.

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

**How does it handle true scale?**
See "Big numbers without shaking" above. In short: do the large sums on the processor, and give the graphics card
only small numbers, measured from the camera.

**Can I travel faster than light?**
No, but you can let time run faster. The app leaves out what Einstein found: on a real ship near the speed of
light, less time would pass on board than on the Earth, and the sky would look squeezed and coloured. The date
shows the time on the Earth.

**Why is the normal picture not to scale?**
See `lib/scale.ts` above. It is a deliberate trade: correct order and readable
view, in exchange for true proportions. The panel always shows the real figures.

**Are the positions real?**
The directions are, closely. JPL gives its planet formula an error of well under one degree
for 1800 to 2050. The moons other than ours are on round orbits here, which puts them up to a few
degrees off: about 1, and 3.5 for Titan, whose real orbit is the least round. Outside those years everything slowly gets less exact.

**How do you know the eclipses are right?**
There is a test with NASA's table of ten years of eclipses. The code never sees the table while
it works. It only knows the orbits, and the dates come out the same.

**Why not use the shadows that Three.js has?**
They follow the picture, and the picture is not to scale. See `eclipseShade.tsx` above.

**Why is there not an eclipse every month?**
The Moon's orbit is tilted by 5 degrees. That sounds small, but at the Moon's distance it is
more than 30,000 km up or down, and the Earth is only 12,756 km wide.

**Is this live data from NASA?**
It is NASA JPL's data, but saved. JPL does not allow a website to call its service from the page, and the
paths change so rarely that nothing is lost. For the future, they are JPL's plan.

**How do you know the paths are right?**
The tests compare them with what NASA published separately: how closely Voyager 2 passed Neptune, how fast Parker is
at the Sun, and the day that Voyager 1 was one light-day away.

**How can 2,000 asteroids move without slowing it down?**
The graphics card works out their places, all at the same time. The page sends it one number per frame.

**Why does Cassini not end up inside Saturn on the map?**
Planets are drawn far too large there, so near a planet the craft is moved outwards. In true scale nothing is moved.

**Why are the moons of Mars missing?**
They are 22 and 12 km wide. In true proportion to Mars they would be smaller than a pixel.

**What else is simplified?**
- The Earth is a perfect ball. The real one is a little flat, which moves an eclipse path slightly.
- Clocks are treated as 69 seconds behind steady astronomical time, which is right for today. In other
  centuries the gap differs, by minutes or more, and so do the eclipse times.
- Only the Earth and the Moon cast shadows on each other. Jupiter's moons have eclipses too, but
  not here.
- The red of an eclipsed Moon is much brighter here than in reality.
- On the map, spacecraft all have the same size, and are far too large.
- The shapes of the spacecraft are sketches. So are the dents of Psyche, Eros, Bennu and Apophis.
- While OSIRIS-REx is at Bennu, it stands still beside it. The real one flew around it.
- Large parts of some moon maps are painted guesses, because no spacecraft has photographed them well.

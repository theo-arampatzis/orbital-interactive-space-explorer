const REPOSITORY = 'https://github.com/theo-arampatzis/orbital-interactive-space-explorer'

/** One line about the controls, and the full help and credits folded away beside it. */
export function Help() {
  return (
    <footer className="help">
      <details>
        <summary>
          Help<span className="wide"> and credits</span>
        </summary>
        <div className="panel">
          <p>
            Drag to rotate, scroll or pinch to zoom, right-drag or use two fingers to pan. Select a
            name, planet or moon to visit it.
          </p>
          <p>
            <b>True scale</b> shows everything at its real size and distance. From one body to
            another you then travel at the speed of light. The time bar sets how fast time runs, so
            also how long that takes to watch.
          </p>
          <p>
            <b>Asteroids</b> and <b>Spacecraft</b> add more places to the list and to the view. A
            spacecraft has a timeline: pick a moment to go there, or play the whole mission.
          </p>
          <p>
            In the normal view, sizes and distances are compressed to fit, and far planets are drawn
            larger so that you can find them. The figures are the real ones. Planets and moons are where they
            really are on the date, to within a few degrees. Spacecraft are drawn far too large, and clear of the planets they pass. Their paths after today are plans. At high speeds spins and fast moons are
            slowed down so you can see them. Pick a date to see them in their real places. Eclipse shadows are worked out from real sizes and
            distances, not from this view.
          </p>
          {/* The CC BY licence of some maps asks for credit wherever they are shown. */}
          <p>
            Maps: NASA, JPL, USGS, NASA’s Scientific Visualization Studio, Lunar and Planetary
            Institute, Space Science Institute, UCLA, MPS, DLR, IDA, Johns Hopkins APL, Southwest
            Research Institute, Solar System Scope, Shady Tex, NestaEric (some{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). All were resized,
            and some were recoloured, combined or filled in where no spacecraft has looked. See the{' '}
            <a href={`${REPOSITORY}/blob/main/src/assets/textures/CREDITS.md`}>full map credits</a>.
          </p>
          <p>
            Figures: NASA and JPL. Paths of spacecraft and orbits of asteroids: NASA/JPL-Caltech,
            Horizons and the Small-Body Database. They do not endorse this project.{' '}
            {/* The build makes this file. See vite.config.ts. */}
            <a href="./licences.txt">Font and code licences</a>
          </p>
          <p>
            <a href={REPOSITORY}>Source code on GitHub</a>
          </p>
        </div>
      </details>
      <a className="wide" href={REPOSITORY}>
        Source code
      </a>
      <p className="wide">Drag to rotate, scroll to zoom, click a planet to visit it</p>
    </footer>
  )
}

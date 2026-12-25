const HAS_ROOM = window.matchMedia('(min-width: 821px) and (min-height: 501px)').matches

const MAP_CREDITS =
  'https://github.com/theo-arampatzis/orbital-interactive-space-explorer/blob/main/src/assets/textures/CREDITS.md'

/** Controls and credits. Open at first where there is room, folded away on a phone. */
export function Help() {
  return (
    <details className="help" open={HAS_ROOM}>
      <summary>
        Help<span className="wide"> and credits</span>
      </summary>
      <div>
        <p>
          Drag to rotate, scroll or pinch to zoom, right-drag or use two fingers to pan. Select a
          name, planet or moon to visit it.
        </p>
        <p>
          Sizes and distances are compressed to fit the view. The figures are the real ones. Planets
          and moons are where they really are on the date, to within a few degrees. At high speeds
          spins and fast moons are slowed down so you can see them. Eclipse shadows are worked out
          from real sizes and distances, not from this view.
        </p>
        {/* The CC BY licence of some maps asks for credit wherever they are shown. */}
        <p>
          Maps: NASA, JPL, USGS, NASA’s Scientific Visualization Studio, Lunar and Planetary
          Institute, Space Science Institute, Solar System Scope, Shady Tex, NestaEric (some{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). All were resized,
          and some were recoloured, combined or filled in where no
          spacecraft has looked. See the <a href={MAP_CREDITS}>full map credits</a>.
        </p>
        <p>
          Figures: NASA and JPL.{' '}
          {/* The build makes this file. See vite.config.ts. */}
          <a href="./licences.txt">Font and code licences</a>
        </p>
      </div>
    </details>
  )
}

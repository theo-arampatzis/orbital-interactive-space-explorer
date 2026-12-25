const HAS_ROOM = window.matchMedia('(min-width: 821px) and (min-height: 501px)').matches

const MAP_CREDITS =
  'https://github.com/theo-arampatzis/orbital-interactive-space-explorer/blob/main/src/assets/textures/CREDITS.md'

/** Controls and credits. Open at first where there is room, folded away on a phone. */
export function Help() {
  return (
    <details className="help" open={HAS_ROOM}>
      <summary>Help and credits</summary>
      <div>
        <p>
          Drag to rotate, scroll or pinch to zoom, right-drag or use two fingers to pan. Select a
          name or a planet to visit it.
        </p>
        <p>
          Sizes and distances are compressed to fit the view. The figures are the real ones. Planets
          move at their average speed on round orbits, so their places are close, not exact. From
          1 day per second up, their spin is slowed down so you can see it.
        </p>
        {/* The CC BY licence of some maps asks for credit wherever they are shown. */}
        <p>
          Maps: NASA, USGS, Solar System Scope, Shady Tex, NestaEric (some{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). All were resized,
          and some were recoloured or combined. See the <a href={MAP_CREDITS}>full map credits</a>.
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

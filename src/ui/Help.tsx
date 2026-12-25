const HAS_ROOM = window.matchMedia('(min-width: 821px) and (min-height: 501px)').matches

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
        <p>Sizes and distances are compressed to fit the view. The figures are the real ones.</p>
        {/* The CC BY licence of some maps asks for credit wherever they are shown. */}
        <p>
          Maps: NASA, USGS, Solar System Scope, Shady Tex, NestaEric (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized). Figures:
          NASA and JPL.
        </p>
      </div>
    </details>
  )
}

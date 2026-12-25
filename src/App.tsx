import { useEffect } from 'react'
import { SpaceScene } from './scene/SpaceScene'
import { useOrbital } from './store'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { SelectionReadout } from './ui/SelectionReadout'

export function App() {
  const select = useOrbital((state) => state.select)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') select(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [select])

  return (
    <main>
      <ErrorBoundary>
        <SpaceScene />
      </ErrorBoundary>

      <header>
        <h1>Orbital</h1>
        <button type="button" onClick={() => select(null)}>
          Whole system
        </button>
      </header>

      <SelectionReadout />

      <footer>
        <p>Drag to rotate, scroll or pinch to zoom, right-drag to pan. Select a name or a planet to visit it.</p>
        <p>Sizes and distances are compressed to fit the view.</p>
        {/* The CC BY licence of some maps asks for credit wherever they are shown. */}
        <p>
          Maps: NASA, USGS, Solar System Scope, Shady Tex, NestaEric (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized)
        </p>
      </footer>
    </main>
  )
}

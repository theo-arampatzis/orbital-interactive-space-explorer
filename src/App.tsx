import { useEffect } from 'react'
import { CLEAR_AREA_ID } from './lib/clearArea'
import { SpaceScene } from './scene/SpaceScene'
import { useOrbital } from './store'
import { BodyList } from './ui/BodyList'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { FactsPanel } from './ui/FactsPanel'
import { FlightPanel } from './ui/FlightPanel'
import { Help } from './ui/Help'
import { Loading } from './ui/Loading'
import { Modes } from './ui/Modes'
import { TimeControls } from './ui/TimeControls'
import { Tools } from './ui/Tools'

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
        <Loading />
      </ErrorBoundary>

      <div className="overlay">
        <h1>Orbital</h1>
        <Tools />
        <Modes />
        <BodyList />
        {/* Empty on purpose: the camera centres on this space. See lib/clearArea.ts. */}
        <div id={CLEAR_AREA_ID} />
        <FlightPanel />
        <TimeControls />
        <FactsPanel />
        <Help />
      </div>
    </main>
  )
}

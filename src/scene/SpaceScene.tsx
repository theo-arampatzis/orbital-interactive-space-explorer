import { Canvas } from '@react-three/fiber'
import { Fragment, Suspense, useRef, type RefObject } from 'react'
import { PLANETS } from '../data/bodies'
import { useOrbital } from '../store'
import { Labels } from '../ui/Labels'
import { CameraRig } from './CameraRig'
import { Clock } from './Clock'
import { DepthRange, MAP_RANGE } from './DepthRange'
import { EclipseShade } from './eclipseShade'
import { FreeFlight } from './FreeFlight'
import { LightTrip } from './LightTrip'
import { OnScreen } from './OnScreen'
import { OrbitPath } from './OrbitPath'
import { Planet } from './Planet'
import { Redraw } from './Redraw'
import { SkyLight } from './SkyLight'
import { Starfield } from './Starfield'
import { Sun } from './Sun'

/** The 3D viewport. Everything inside Canvas is Three.js, written as React. */
export function SpaceScene() {
  const playing = useOrbital((state) => state.playing)
  const flying = useOrbital((state) => state.flying)
  const tripTo = useOrbital((state) => state.tripTo)
  const trueScale = useOrbital((state) => state.trueScale)
  const stage = useRef<HTMLDivElement>(null)

  return (
    <div className="stage" ref={stage}>
      <Canvas
        // flat turns off film-style colour grading, so the maps keep their own colours.
        flat
        // While paused, draw only when something changes. See Redraw.tsx.
        frameloop={playing ? 'always' : 'demand'}
        camera={{ fov: 45, ...MAP_RANGE, position: [-37, 63, 102] }}
        // The mouse is followed on the whole stage, so a drag can also begin on a name.
        eventSource={stage as RefObject<HTMLDivElement>}
        eventPrefix="client"
      >
        <color attach="background" args={['#05070a']} />
        <SkyLight />
        <Starfield />
        <Clock />
        <Redraw />
        <EclipseShade />
        <CameraRig />
        {flying && <FreeFlight />}
        {tripTo && <LightTrip to={tripTo} />}
        <DepthRange />

        {/* Another scale changes the size of everything, so everything is built again. */}
        <Fragment key={trueScale ? 'true scale' : 'map'}>
          {PLANETS.map((planet) => (
            <OrbitPath key={planet.id} planet={planet} />
          ))}

          {/* Shows the bodies once their surface maps have finished loading. */}
          <Suspense fallback={null}>
            <Sun />
            {PLANETS.map((planet) => (
              <Planet key={planet.id} planet={planet} />
            ))}
            <OnScreen />
          </Suspense>
        </Fragment>
      </Canvas>
      <Labels />
    </div>
  )
}

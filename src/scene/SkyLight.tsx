import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import type { AmbientLight } from 'three'
import { openPlanetId, useOrbital } from '../store'

/** Close up, night sides are dark but not lost. */
const CLOSE = 0.35
/** From afar half of the planets show their night side, so they get more light to be found. */
const FAR = 1.1
const CHANGE_PER_SECOND = 0.6

/** A little light from everywhere, which fades between the two as the camera flies. */
export function SkyLight() {
  const light = useRef<AmbientLight>(null)
  const invalidate = useThree((state) => state.invalidate)

  useFrame((_, delta) => {
    if (!light.current) return
    const state = useOrbital.getState()
    const goal = openPlanetId(state) === null || state.replay ? FAR : CLOSE
    const left = goal - light.current.intensity
    if (left === 0) return
    const step = Math.min(delta, 0.1) * CHANGE_PER_SECOND
    light.current.intensity = Math.abs(left) <= step ? goal : light.current.intensity + Math.sign(left) * step
    invalidate()
  })

  return <ambientLight ref={light} intensity={FAR} />
}

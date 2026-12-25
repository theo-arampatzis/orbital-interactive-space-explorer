import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { BufferAttribute, BufferGeometry, ShaderMaterial } from 'three'
import { clock } from '../lib/clock'
import { KM_PER_AU } from '../lib/orbit'
import { DISTANCE_POWER, EARTH_DISTANCE, isTrueScale } from '../lib/scale'
import { useOrbital } from '../store'

/**
 * Finds the place of every asteroid on the graphics card, which does all of them at the same time.
 * The steps are those of lib/orbit.ts.
 */
const vertexShader = /* glsl */ `
  // Size of the orbit in au, its stretch, its tilt, and where it crosses the plane of the Earth's orbit.
  attribute vec4 oval;
  // The direction of the closest point, and the place on the orbit on the first day.
  attribute vec2 start;
  uniform float days;
  uniform float pixels;
  uniform bool trueScale;

  void main() {
    float size = oval.x;
    float stretch = oval.y;
    float mean = start.y + ${((0.9856076686 * Math.PI) / 180).toFixed(9)} * pow(size, -1.5) * days;
    mean = mod(mean, 6.283185307);
    float angle = mean;
    for (int i = 0; i < 4; i++) {
      angle -= (angle - stretch * sin(angle) - mean) / (1.0 - stretch * cos(angle));
    }
    vec2 flat2 = size * vec2(cos(angle) - stretch, sqrt(1.0 - stretch * stretch) * sin(angle));
    float c = cos(start.x);
    float s = sin(start.x);
    float along = flat2.x * c - flat2.y * s;
    float across = flat2.x * s + flat2.y * c;
    float level = across * cos(oval.z);
    float n = cos(oval.w);
    float m = sin(oval.w);
    vec3 place = vec3(along * n - level * m, across * sin(oval.z), -(along * m + level * n));
    float away = length(place);
    place *= trueScale
      ? ${KM_PER_AU.toFixed(1)}
      : ${EARTH_DISTANCE.toFixed(4)} * pow(away, ${DISTANCE_POWER.toFixed(4)}) / away;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
    gl_PointSize = pixels;
  }
`

const fragmentShader = /* glsl */ `
  uniform float strength;
  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(0.76, 0.71, 0.63, strength);
    #include <colorspace_fragment>
  }
`

/** On the map the belt is always there, but faint. */
const FAINT = 0.3
const CLEAR = 0.8

interface BeltData {
  geometry: BufferGeometry
  firstDay: number
}

async function loadBelt(): Promise<BeltData> {
  const { default: saved } = await import('../data/saved/belt.json')
  const bytes = Uint8Array.from(atob(saved.data), (letter) => letter.charCodeAt(0))
  const numbers = new Float32Array(bytes.buffer)
  const ovals = new Float32Array(saved.count * 4)
  const starts = new Float32Array(saved.count * 2)
  for (let i = 0; i < saved.count; i++) {
    ovals.set(numbers.subarray(i * 6, i * 6 + 4), i * 4)
    starts.set(numbers.subarray(i * 6 + 4, i * 6 + 6), i * 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('oval', new BufferAttribute(ovals, 4))
  geometry.setAttribute('start', new BufferAttribute(starts, 2))
  geometry.setDrawRange(0, saved.count)
  return { geometry, firstDay: saved.day }
}

/** The largest asteroids, each as a dot on its real orbit, and the Trojans on the orbit of Jupiter. */
export function Belt() {
  const invalidate = useThree((state) => state.invalidate)
  const pixelRatio = useThree((state) => state.viewport.dpr)
  const chosen = useOrbital((state) => state.group === 'asteroids')
  const watching = useOrbital((state) => state.eclipse !== null)
  const [belt, setBelt] = useState<BeltData | null>(null)
  const [material] = useState(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          days: { value: 0 },
          pixels: { value: 1 },
          strength: { value: FAINT },
          trueScale: { value: isTrueScale() },
        },
        transparent: true,
        depthWrite: false,
      }),
  )

  // The planets come first. Without the belt the page still works, so nobody has to hear of a failure.
  useEffect(() => {
    let wanted = true
    loadBelt().then(
      (loaded) => wanted && setBelt(loaded),
      () => {},
    )
    return () => {
      wanted = false
    }
  }, [])
  useEffect(() => invalidate(), [belt, invalidate])

  useFrame(() => {
    if (!belt) return
    material.uniforms.days.value = clock.days - belt.firstDay
    material.uniforms.pixels.value = (chosen ? 2 : 1.6) * pixelRatio
    material.uniforms.strength.value = chosen ? CLEAR : FAINT
  })

  // At true scale dots mark the planets, so these would only confuse, unless somebody asks for them.
  if (!belt || watching || (isTrueScale() && !chosen)) return null
  return <points geometry={belt.geometry} material={material} frustumCulled={false} raycast={() => null} />
}

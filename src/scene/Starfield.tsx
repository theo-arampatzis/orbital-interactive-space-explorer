import { useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry, Color, Quaternion, Vector3 } from 'three'
import { skyDirection } from '../lib/axis'

const COUNT = 8000
/** The part of the stars that belongs to the band of the Milky Way. */
const IN_BAND = 0.45

const vertexShader = /* glsl */ `
  attribute float size;
  attribute vec4 tint;
  uniform float pixelRatio;
  varying vec4 vTint;
  void main() {
    vTint = tint;
    gl_PointSize = size * pixelRatio;
    // Only the turn of the camera counts, not its place, so no flight gets nearer to a star.
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    // As deep as the picture goes, so everything else is in front.
    gl_Position.z = gl_Position.w;
  }
`

const fragmentShader = /* glsl */ `
  varying vec4 vTint;
  void main() {
    // A soft round dot. A plain point is a hard square, which flickers when the view turns.
    float edge = 1.0 - smoothstep(0.1, 0.5, distance(gl_PointCoord, vec2(0.5)));
    gl_FragColor = vec4(vTint.rgb, vTint.a * edge);
    #include <colorspace_fragment>
  }
`

/** Random numbers that are the same on every visit, so the sky is too. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296
    return state / 4_294_967_296
  }
}

function createStars(): BufferGeometry {
  const random = createRandom(7)
  const positions = new Float32Array(COUNT * 3)
  const sizes = new Float32Array(COUNT)
  const tints = new Float32Array(COUNT * 4)
  const place = new Vector3()
  const color = new Color()
  // The pole of the Milky Way, so the band crosses the sky where the real one does.
  const band = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), skyDirection(192.86, 27.13))

  for (let i = 0; i < COUNT; i++) {
    const inBand = random() < IN_BAND
    // Three random numbers together make most stars land near the middle of the band.
    const height = inBand ? (random() + random() + random() - 1.5) * 0.22 : random() * 2 - 1
    const angle = random() * Math.PI * 2
    const flat = Math.sqrt(1 - height * height)
    place.set(flat * Math.cos(angle), height, flat * Math.sin(angle)).applyQuaternion(band)
    place.toArray(positions, i * 3)

    // Many faint stars and a few bright ones, as in the real sky.
    const bright = random() ** (inBand ? 9 : 5)
    sizes[i] = 1.8 + bright * 2.4
    // From warm to cool white.
    color.setHSL(random() < 0.4 ? 0.09 : 0.6, 0.5 * random(), 0.86)
    color.toArray(tints, i * 4)
    tints[i * 4 + 3] = 0.28 + bright * 0.72
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('size', new BufferAttribute(sizes, 1))
  geometry.setAttribute('tint', new BufferAttribute(tints, 4))
  return geometry
}

/** The background. Only the band of the Milky Way is in its real place, not each star. */
export function Starfield() {
  const pixelRatio = useThree((state) => state.viewport.dpr)
  const geometry = useMemo(createStars, [])
  const uniforms = useMemo(() => ({ pixelRatio: { value: 1 } }), [])
  uniforms.pixelRatio.value = pixelRatio

  return (
    <points geometry={geometry} raycast={() => null} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  )
}
